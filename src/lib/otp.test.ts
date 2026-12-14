import { describe, expect, it } from "bun:test";

import {
  MAX_SENDS_PER_WINDOW,
  OTP_LENGTH,
  RESEND_COOLDOWN_MS,
  SEND_WINDOW_MS,
  evaluateSend,
  generateOtp,
  hashOtp,
  otpMatches,
} from "@/lib/otp";

const SECRET = "test-secret";

describe("otp codes", () => {
  it("generates zero-padded numeric codes of fixed length", () => {
    for (let i = 0; i < 200; i++) {
      expect(generateOtp()).toMatch(new RegExp(`^\\d{${OTP_LENGTH}}$`));
    }
  });

  it("matches only the right code, user, and secret", () => {
    const hash = hashOtp("123456", "u1", SECRET);
    expect(otpMatches("123456", "u1", hash, SECRET)).toBe(true);
    expect(otpMatches("123457", "u1", hash, SECRET)).toBe(false);
    expect(otpMatches("123456", "u2", hash, SECRET)).toBe(false);
    expect(otpMatches("123456", "u1", hash, "other")).toBe(false);
    expect(otpMatches("123456", "u1", "not-hex", SECRET)).toBe(false);
  });
});

describe("evaluateSend", () => {
  const t0 = new Date("2026-12-13T10:00:00Z");
  const at = (ms: number) => new Date(t0.getTime() + ms);

  it("allows the first send", () => {
    expect(evaluateSend(null, t0)).toEqual({
      allowed: true,
      sendCount: 1,
      windowStart: t0,
    });
  });

  it("enforces the resend cooldown", () => {
    const state = { sendCount: 1, windowStart: t0, lastSentAt: t0 };
    expect(evaluateSend(state, at(10_000))).toEqual({
      allowed: false,
      retryAfterSeconds: 50,
    });
    expect(evaluateSend(state, at(RESEND_COOLDOWN_MS)).allowed).toBe(true);
  });

  it("caps sends per window, then resets when the window ends", () => {
    const state = {
      sendCount: MAX_SENDS_PER_WINDOW,
      windowStart: t0,
      lastSentAt: at(SEND_WINDOW_MS - 120_000),
    };
    const blocked = evaluateSend(state, at(SEND_WINDOW_MS - 60_000));
    expect(blocked).toEqual({ allowed: false, retryAfterSeconds: 60 });

    const reset = evaluateSend(state, at(SEND_WINDOW_MS));
    expect(reset).toEqual({
      allowed: true,
      sendCount: 1,
      windowStart: at(SEND_WINDOW_MS),
    });
  });

  it("increments within the window", () => {
    const state = { sendCount: 2, windowStart: t0, lastSentAt: t0 };
    expect(evaluateSend(state, at(RESEND_COOLDOWN_MS))).toEqual({
      allowed: true,
      sendCount: 3,
      windowStart: t0,
    });
  });
});
