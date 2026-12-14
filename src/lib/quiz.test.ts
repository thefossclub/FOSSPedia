import { describe, expect, it } from "bun:test";

import {
  areResultsReleased,
  canTakeQuiz,
  getQuizPhase,
  type QuizPhase,
  type QuizWindow,
} from "@/lib/quiz";

const published: QuizWindow = {
  startAt: "2026-01-01T12:00:00Z",
  endAt: "2026-01-01T13:00:00Z",
  status: "PUBLISHED",
};

describe("quiz window", () => {
  const cases: [string, string, QuizPhase, boolean, boolean][] = [
    ["before start", "11:59:59", "UPCOMING", false, false],
    ["at start", "12:00:00", "LIVE", true, false],
    ["after start", "12:00:01", "LIVE", true, false],
    ["before end", "12:59:59", "LIVE", true, false],
    ["at end", "13:00:00", "LIVE", true, false],
    ["after end", "13:00:01", "ENDED", false, true],
  ];

  for (const [label, time, phase, canTake, released] of cases) {
    it(label, () => {
      const now = new Date(`2026-01-01T${time}Z`);

      expect(getQuizPhase(published, now)).toBe(phase);
      expect(canTakeQuiz(published, now)).toBe(canTake);
      expect(areResultsReleased(published, now)).toBe(released);
    });
  }

  it("keeps a draft closed even after its end time", () => {
    const quiz = { ...published, status: "DRAFT" } as const;
    const now = new Date("2026-01-01T13:00:01Z");

    expect(getQuizPhase(quiz, now)).toBe("DRAFT");
    expect(canTakeQuiz(quiz, now)).toBe(false);
    expect(areResultsReleased(quiz, now)).toBe(false);
  });

  it("prevents taking an archived quiz during its scheduled window", () => {
    const quiz = { ...published, status: "ARCHIVED" } as const;
    const during = new Date("2026-01-01T12:30:00Z");
    const after = new Date("2026-01-01T13:00:01Z");

    expect(getQuizPhase(quiz, during)).toBe("ARCHIVED");
    expect(canTakeQuiz(quiz, during)).toBe(false);
    expect(areResultsReleased(quiz, during)).toBe(false);
    expect(areResultsReleased(quiz, after)).toBe(true);
  });
});
