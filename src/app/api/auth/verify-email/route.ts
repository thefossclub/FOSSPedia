import { NextResponse } from "next/server";
import { VERIFY_ERROR_MESSAGES, verifyCode } from "@/lib/email-verification";
import { prisma } from "@/lib/prisma";
import { firstZodError, verifyEmailSchema } from "@/lib/validation";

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

  const parsed = verifyEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstZodError(parsed.error) },
      { status: 400 }
    );
  }
  const { email, code } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, emailVerified: true },
  });
  if (!user) {
    return NextResponse.json(
      { error: VERIFY_ERROR_MESSAGES.used_or_missing, code: "used_or_missing" },
      { status: 400 }
    );
  }
  if (user.emailVerified) {
    return NextResponse.json({ verified: true });
  }

  const result = await verifyCode(user.id, code);
  if (!result.ok) {
    return NextResponse.json(
      { error: VERIFY_ERROR_MESSAGES[result.reason], code: result.reason },
      { status: result.reason === "locked" ? 429 : 400 }
    );
  }
  return NextResponse.json({ verified: true });
}
