import {
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MS,
  evaluateSend,
  generateOtp,
  hashOtp,
  otpMatches,
} from "@/lib/otp";
import { sendMail, verificationEmail } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not configured");
  return value;
}

export type IssueResult =
  | { ok: true }
  | { ok: false; reason: "rate_limited"; retryAfterSeconds: number }
  | { ok: false; reason: "send_failed" };

/** Create (or replace) the user's code and email it. Enforces the resend cooldown and the per-hour cap...a new code replaces the old one, so only the latest email
 * works
 */
export async function issueVerificationCode(user: {
  id: string;
  name: string;
  email: string;
}): Promise<IssueResult> {
  const now = new Date();
  const previous = await prisma.emailVerification.findUnique({
    where: { userId: user.id },
  });

  const decision = evaluateSend(previous, now);
  if (!decision.allowed) {
    return {
      ok: false,
      reason: "rate_limited",
      retryAfterSeconds: decision.retryAfterSeconds,
    };
  }

  const code = generateOtp();
  const data = {
    codeHash: hashOtp(code, user.id, secret()),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    attempts: 0,
    sendCount: decision.sendCount,
    windowStart: decision.windowStart,
    lastSentAt: now,
  };
  await prisma.emailVerification.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  });

  try {
    await sendMail({
      to: user.email,
      ...verificationEmail(user.name, code, OTP_TTL_MS / 60000),
    });
  } catch (error) {
    console.error("Failed to send verification email", error);
    return { ok: false, reason: "send_failed" };
  }
  return { ok: true };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "expired" | "used_or_missing" | "locked" };

export async function verifyCode(
  userId: string,
  code: string
): Promise<VerifyResult> {
  const record = await prisma.emailVerification.findUnique({
    where: { userId },
  });
  if (!record) return { ok: false, reason: "used_or_missing" };
  if (record.expiresAt.getTime() <= Date.now()) {
    await prisma.emailVerification.deleteMany({ where: { id: record.id } });
    return { ok: false, reason: "expired" };
  }

  const counted = await prisma.emailVerification.updateMany({
    where: { id: record.id, attempts: { lt: OTP_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) return { ok: false, reason: "locked" };
  if (!otpMatches(code, userId, record.codeHash, secret())) {
    return { ok: false, reason: "invalid" };
  }

  const consumed = await prisma.$transaction(async (tx) => {
    const deleted = await tx.emailVerification.deleteMany({
      where: { id: record.id },
    });
    if (deleted.count === 0) return false;
    await tx.user.update({
      where: { id: userId },
      data: { emailVerified: new Date() },
    });
    return true;
  });
  return consumed ? { ok: true } : { ok: false, reason: "used_or_missing" };
}

export const VERIFY_ERROR_MESSAGES: Record<
  Exclude<VerifyResult, { ok: true }>["reason"],
  string
> = {
  invalid: "That code is incorrect. Try again.",
  expired: "That code has expired.",
  used_or_missing:
    "No active code for this account. It may already be used - request a new one.",
  locked: "Too many incorrect attempts.",
};
