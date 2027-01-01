import { NextResponse } from "next/server";
import { issueVerificationCode } from "@/lib/email-verification";
import { prisma } from "@/lib/prisma";
import { firstZodError, resendVerificationSchema } from "@/lib/validation";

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

  const parsed = resendVerificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: firstZodError(parsed.error) },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true, emailVerified: true },
  });

  if (user && !user.emailVerified) {
    const result = await issueVerificationCode(user);
    if (!result.ok && result.reason === "rate_limited") {
      return NextResponse.json(
        {
          error: `Please wait ${result.retryAfterSeconds}s before requesting another code.`,
          code: "rate_limited",
          retryAfterSeconds: result.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(result.retryAfterSeconds) },
        }
      );
    }
    if (!result.ok) {
      return NextResponse.json(
        { error: "Could not send the email. Please try again shortly." },
        { status: 502 }
      );
    }
  }
  return NextResponse.json({ sent: true });
}
