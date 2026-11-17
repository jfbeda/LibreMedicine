import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/questions/types";
import { accuracy, latestAttempts, summarizeProgress, type Attempt } from "./summary";

const q = (id: string, tags: string[]): Question => ({ id, tags }) as Question;
const questions = [
  q("resp-1", ["respiratory"]),
  q("resp-2", ["respiratory"]),
  q("cardio-1", ["cardiovascular"]),
  q("presc-1", ["prescribing", "emergency-medicine"]),
];
const at = (question_id: string, correct: boolean, minute: number): Attempt => ({
  question_id,
  chosen: "A",
  correct,
  created_at: `2026-11-17T10:${String(minute).padStart(2, "0")}:00Z`,
});

describe("latestAttempts", () => {
  it("keeps the most recent attempt per question regardless of order", () => {
    const latest = latestAttempts([at("resp-1", true, 5), at("resp-1", false, 1), at("resp-1", false, 3)]);
    expect(latest.get("resp-1")?.correct).toBe(true);
  });
});

describe("summarizeProgress", () => {
  it("returns zeros for a new user", () => {
    const s = summarizeProgress(questions, []);
    expect(s.answered).toBe(0);
    expect(s.correct).toBe(0);
    expect(s.weakTopics).toEqual([]);
    expect(s.revisit).toEqual([]);
    expect(s.topics.map((t) => t.tag)).toEqual(["cardiovascular", "respiratory", "emergency-medicine", "prescribing"]);
  });

  it("counts each question once, using the latest attempt", () => {
    const s = summarizeProgress(questions, [at("resp-1", false, 1), at("resp-1", true, 2), at("resp-2", false, 3)]);
    expect(s.answered).toBe(2);
    expect(s.correct).toBe(1);
    const resp = s.topics.find((t) => t.tag === "respiratory");
    expect(resp).toMatchObject({ total: 2, answered: 2, correct: 1 });
  });

  it("lists questions whose latest attempt was wrong, newest first", () => {
    const s = summarizeProgress(questions, [
      at("resp-2", false, 1),
      at("cardio-1", false, 4),
      at("resp-1", false, 2),
      at("resp-1", true, 3),
    ]);
    expect(s.revisit.map((x) => x.id)).toEqual(["cardio-1", "resp-2"]);
  });

  it("orders weak topics by accuracy, lowest first", () => {
    const s = summarizeProgress(questions, [at("cardio-1", false, 1), at("resp-1", true, 2), at("resp-2", false, 3)]);
    expect(s.weakTopics.map((t) => t.tag)).toEqual(["cardiovascular", "respiratory"]);
  });

  it("counts a question in every topic it belongs to", () => {
    const s = summarizeProgress(questions, [at("presc-1", true, 1)]);
    expect(s.topics.find((t) => t.tag === "prescribing")?.answered).toBe(1);
    expect(s.topics.find((t) => t.tag === "emergency-medicine")?.answered).toBe(1);
  });

  it("ignores attempts at removed questions in counts but keeps them in history", () => {
    const s = summarizeProgress(questions, [at("deleted-question", true, 1)]);
    expect(s.answered).toBe(0);
    expect(s.recent).toHaveLength(1);
    expect(s.recent[0].question).toBeUndefined();
  });

  it("limits recent history", () => {
    const many = Array.from({ length: 30 }, (_, i) => at("resp-1", true, i));
    expect(summarizeProgress(questions, many, 5).recent).toHaveLength(5);
  });
});

describe("accuracy", () => {
  it("is 0 when nothing is answered", () => {
    expect(accuracy({ answered: 0, correct: 0 })).toBe(0);
    expect(accuracy({ answered: 4, correct: 3 })).toBe(0.75);
  });
});
