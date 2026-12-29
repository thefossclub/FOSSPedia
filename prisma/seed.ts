import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const HOUR = 60 * 60 * 1000;

async function upsertUser(
  email: string,
  name: string,
  password: string,
  role: "USER" | "ADMIN"
) {
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.user.upsert({
    where: { email },
    update: { name, role },
    create: { email, name, role, passwordHash },
  });
}

async function createQuiz(input: {
  title: string;
  description: string;
  startAt: Date;
  endAt: Date;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  authorId: string;
  questions: {
    text: string;
    explanation?: string;
    points?: number;
    options: { text: string; isCorrect?: boolean }[];
  }[];
}) {
  // Remove any previous version of this seeded quiz (cascades to questions/attempts).
  await prisma.quiz.deleteMany({ where: { title: input.title } });

  const quiz = await prisma.quiz.create({
    data: {
      title: input.title,
      description: input.description,
      startAt: input.startAt,
      endAt: input.endAt,
      status: input.status,
      authorId: input.authorId,
      questions: {
        create: input.questions.map((question, index) => ({
          text: question.text,
          explanation: question.explanation,
          points: question.points ?? 1,
          order: index,
          options: {
            create: question.options.map((option, optionIndex) => ({
              text: option.text,
              isCorrect: Boolean(option.isCorrect),
              order: optionIndex,
            })),
          },
        })),
      },
    },
    include: { questions: { include: { options: true } } },
  });

  return quiz;
}

async function seedAttempt(
  quizId: string,
  userId: string,
  picks: (string | null)[]
) {
  const quiz = await prisma.quiz.findUniqueOrThrow({
    where: { id: quizId },
    include: {
      questions: { orderBy: { order: "asc" }, include: { options: true } },
    },
  });

  let score = 0;
  let maxScore = 0;
  const answers = quiz.questions.map((question, index) => {
    maxScore += question.points;
    const pickedText = picks[index] ?? null;
    const option = pickedText
      ? question.options.find((candidate) => candidate.text === pickedText)
      : undefined;
    const isCorrect = Boolean(option?.isCorrect);
    if (isCorrect) score += question.points;
    return {
      questionId: question.id,
      optionId: option?.id ?? null,
      isCorrect,
      pointsAwarded: isCorrect ? question.points : 0,
    };
  });

  await prisma.attempt.create({
    data: {
      quizId,
      userId,
      status: "SUBMITTED",
      score,
      maxScore,
      submittedAt: new Date(quiz.endAt.getTime() - 10 * 60 * 1000),
      answers: { create: answers },
    },
  });
}

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@example.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin12345";
  const adminName = process.env.SEED_ADMIN_NAME || "Quiz Admin";

  const admin = await upsertUser(adminEmail, adminName, adminPassword, "ADMIN");
  const alice = await upsertUser(
    "alice@example.com",
    "Alice Verma",
    "password123",
    "USER"
  );
  const bob = await upsertUser(
    "bob@example.com",
    "Bob Nair",
    "password123",
    "USER"
  );
  const carol = await upsertUser(
    "carol@example.com",
    "Carol Iyer",
    "password123",
    "USER"
  );

  const now = new Date();

  // 1) A quiz that has already ended — shows results and feeds the leaderboard.
  const pastQuiz = await createQuiz({
    title: "FOSS Fundamentals — Demo (ended)",
    description:
      "A short demo quiz that has already closed, so you can see results right away.",
    startAt: new Date(now.getTime() - 26 * HOUR),
    endAt: new Date(now.getTime() - 23 * HOUR),
    status: "PUBLISHED",
    authorId: admin.id,
    questions: [
      {
        text: "Which license is known as a copyleft license?",
        explanation:
          "The GPL requires derivative works to be released under the same license.",
        points: 2,
        options: [
          { text: "MIT License" },
          { text: "GNU General Public License (GPL)", isCorrect: true },
          { text: "Apache License 2.0" },
          { text: "BSD 3-Clause" },
        ],
      },
      {
        text: "Git was originally created to manage the source code of which project?",
        explanation:
          "Linus Torvalds wrote Git in 2005 to manage the Linux kernel.",
        points: 1,
        options: [
          { text: "The Linux kernel", isCorrect: true },
          { text: "Mozilla Firefox" },
          { text: "PostgreSQL" },
          { text: "VLC" },
        ],
      },
      {
        text: "What does the acronym FOSS stand for?",
        points: 1,
        options: [
          { text: "Free and Open Source Software", isCorrect: true },
          { text: "Fully Optimized Software Suite" },
          { text: "Free Operating System Standards" },
          { text: "Foundation for Open Software" },
        ],
      },
    ],
  });

  await seedAttempt(pastQuiz.id, alice.id, [
    "GNU General Public License (GPL)",
    "The Linux kernel",
    "Free and Open Source Software",
  ]);
  await seedAttempt(pastQuiz.id, bob.id, [
    "MIT License",
    "The Linux kernel",
    "Free and Open Source Software",
  ]);
  await seedAttempt(pastQuiz.id, carol.id, [
    "GNU General Public License (GPL)",
    "Mozilla Firefox",
    "Foundation for Open Software",
  ]);

  // 2) A quiz that is live right now.
  await createQuiz({
    title: "Saturday Live Quiz — Demo (live now)",
    description:
      "This quiz is open right now. Jump in to try the full live flow.",
    startAt: new Date(now.getTime() - 1 * HOUR),
    endAt: new Date(now.getTime() + 2 * HOUR),
    status: "PUBLISHED",
    authorId: admin.id,
    questions: [
      {
        text: "Which command initialises a new Git repository?",
        explanation:
          "`git init` creates a new repository in the current directory.",
        points: 1,
        options: [
          { text: "git start" },
          { text: "git init", isCorrect: true },
          { text: "git new" },
          { text: "git create" },
        ],
      },
      {
        text: "In which year was the first version of the GPL published?",
        explanation: "GPLv1 was published in 1989.",
        points: 2,
        options: [
          { text: "1985" },
          { text: "1989", isCorrect: true },
          { text: "1991" },
          { text: "1998" },
        ],
      },
      {
        text: "What file conventionally lists a project's dependencies in Node.js?",
        points: 1,
        options: [
          { text: "requirements.txt" },
          { text: "package.json", isCorrect: true },
          { text: "Gemfile" },
          { text: "Cargo.toml" },
        ],
      },
    ],
  });

  // 3) A draft scheduled for the coming Saturday at 18:00 IST (UTC+5:30).
  const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
  const nowIst = new Date(now.getTime() + IST_OFFSET_MS);
  const nextSaturday = new Date(
    Date.UTC(
      nowIst.getUTCFullYear(),
      nowIst.getUTCMonth(),
      nowIst.getUTCDate() + ((6 - nowIst.getUTCDay() + 7) % 7 || 7),
      12,
      30
    )
  );

  await createQuiz({
    title: "Upcoming Saturday Quiz — Demo (draft)",
    description: "A draft you can edit, add questions to and publish.",
    startAt: nextSaturday,
    endAt: new Date(nextSaturday.getTime() + 3 * HOUR),
    status: "DRAFT",
    authorId: admin.id,
    questions: [
      {
        text: "Which of these is a container runtime?",
        points: 1,
        options: [
          { text: "Docker", isCorrect: true },
          { text: "Nginx" },
          { text: "Redis" },
        ],
      },
    ],
  });

  console.log("Seed complete.");
  console.log(`  Admin: ${adminEmail} / ${adminPassword}`);
  console.log(
    "  Participants: alice@example.com, bob@example.com, carol@example.com / password123"
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
