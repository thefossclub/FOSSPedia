import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { issueVerificationCode } from "@/lib/email-verification";
import { prisma } from "@/lib/prisma";
import { firstZodError, registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 }
    );
  }

  // The very first account to register becomes the admin.
  const userCount = await prisma.user.count();
  const role = userCount === 0 ? "ADMIN" : "USER";

  //account stays unverified until the code is confirmed via /api/auth/verify-email.
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password), role },
    select: { id: true, name: true, email: true },
  });

  const sent = await issueVerificationCode(user);
  return NextResponse.json(
    {
      verificationRequired: true,
      email: user.email,
      emailSent: sent.ok,
    },
    { status: 201 }
  );
}
