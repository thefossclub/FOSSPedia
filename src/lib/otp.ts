// Pure helpers for email OTP verification (no database or network access).

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 10 * 60 * 1000; // a code is valid for 10 minutes
export const OTP_MAX_ATTEMPTS = 5; // wrong guesses before the code is burned
export const RESEND_COOLDOWN_MS = 60 * 1000; // minimum gap between emails
export const SEND_WINDOW_MS = 60 * 60 * 1000; // sliding window for the cap below
export const MAX_SENDS_PER_WINDOW = 5; // emails per window per account

/** Cryptographically random numeric code, zero-padded (e.g. "048213"). */
export function generateOtp(): string {
  return randomInt(0, 10 ** OTP_LENGTH)
    .toString()
    .padStart(OTP_LENGTH, "0");
}

/** key is the server secret and the user id is mixed in, so a leaked row cannot be brute forced offline without AUTH_SECRET and a code for
 * one account is useless on another.
 */
export function hashOtp(code: string, userId: string, secret: string): string {
  return createHmac("sha256", secret).update(`${userId}:${code}`).digest("hex");
}

export function otpMatches(
  code: string,
  userId: string,
  storedHash: string,
  secret: string
): boolean {
  const expected = Buffer.from(hashOtp(code, userId, secret), "hex");
  const actual = Buffer.from(storedHash, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export type SendState = {
  sendCount: number;
  windowStart: Date;
  lastSentAt: Date;
};

export type SendDecision =
  | { allowed: true; sendCount: number; windowStart: Date }
  | { allowed: false; retryAfterSeconds: number };

/** decide whether another verification email needs to be sent and what the counters become if it does....`previous` is null for the first send. */
export function evaluateSend(
  previous: SendState | null,
  now: Date
): SendDecision {
  if (!previous) return { allowed: true, sendCount: 1, windowStart: now };

  const sinceLast = now.getTime() - previous.lastSentAt.getTime();
  if (sinceLast < RESEND_COOLDOWN_MS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((RESEND_COOLDOWN_MS - sinceLast) / 1000),
    };
  }

  const windowAge = now.getTime() - previous.windowStart.getTime();
  if (windowAge >= SEND_WINDOW_MS) {
    return { allowed: true, sendCount: 1, windowStart: now };
  }

  if (previous.sendCount >= MAX_SENDS_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((SEND_WINDOW_MS - windowAge) / 1000),
    };
  }

  return {
    allowed: true,
    sendCount: previous.sendCount + 1,
    windowStart: previous.windowStart,
  };
}
