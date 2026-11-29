import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/questions/types";
import { tagLabel } from "@/lib/questions/tags";
import { accuracy, latestAttempts, summarizeProgress, tagProgress, type Attempt } from "./summary";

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
    expect(s.tags).toEqual([]);
    expect(s.revisit).toEqual([]);
  });

  it("counts each question once, using the latest attempt", () => {
    const s = summarizeProgress(questions, [at("resp-1", false, 1), at("resp-1", true, 2), at("resp-2", false, 3)]);
    expect(s.answered).toBe(2);
    expect(s.correct).toBe(1);
    // respiratory has only 2 answered, below the 3 a tag needs to be listed.
    expect(s.tags).toEqual([]);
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

  it("lists tags weakest first, counting a question in every tag it has (23.2)", () => {
    const bank = [
      q("r1", ["respiratory", "asthma"]),
      q("r2", ["respiratory", "asthma"]),
      q("r3", ["respiratory", "asthma"]),
      q("r4", ["respiratory"]),
      q("c1", ["cardiovascular"]),
      q("c2", ["cardiovascular"]),
      q("c3", ["cardiovascular"]),
    ];
    const s = summarizeProgress(bank, [
      at("r1", true, 1),
      at("r2", true, 2),
      at("r3", false, 3),
      at("r4", true, 4),
      at("c1", false, 5),
      at("c2", false, 6),
      at("c3", true, 7),
    ]);
    // cardiovascular 1/3, asthma 2/3, respiratory 3/4.
    expect(s.tags.map((t) => [t.tag, t.answered, t.correct])).toEqual([
      ["cardiovascular", 3, 1],
      ["asthma", 3, 2],
      ["respiratory", 4, 3],
    ]);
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

describe("tagProgress", () => {
  const bank = [
    q("a1", ["respiratory", "asthma"]),
    q("a2", ["asthma", "needs-reference"]),
    q("a3", ["asthma", "paediatrics-x"]),
    q("a4", ["asthma"]),
    q("c1", ["copd"]),
    q("c2", ["copd"]),
    q("c3", ["copd"]),
    q("p1", ["paediatrics-x"]),
  ];
  const latestOf = (attempts: Attempt[]) => latestAttempts(attempts);

  it("lists only tags with at least 3 answered, leaving out automatic tags", () => {
    const latest = latestOf([at("a1", true, 1), at("a2", false, 2), at("a3", true, 3), at("p1", true, 4)]);
    const rows = tagProgress(bank, latest);
    // asthma: 3 answered; paediatrics-x: 2 (a3, p1) and respiratory: 1, below the threshold;
    // needs-reference is automatic.
    expect(rows).toEqual([{ tag: "asthma", label: tagLabel("asthma"), total: 4, answered: 3, correct: 2 }]);
  });

  it("uses the latest attempt and counts each question once", () => {
    const latest = latestOf([at("c1", false, 1), at("c1", true, 2), at("c2", true, 3), at("c3", false, 4)]);
    expect(tagProgress(bank, latest)[0]).toMatchObject({ tag: "copd", answered: 3, correct: 2 });
  });

  it("orders by questions answered, then by name, and applies the limit", () => {
    const all = ["a1", "a2", "a3", "a4", "c1", "c2", "c3"].map((id, i) => at(id, true, i));
    const latest = latestOf(all);
    expect(tagProgress(bank, latest).map((t) => t.tag)).toEqual(["asthma", "copd"]);
    expect(tagProgress(bank, latest, 1).map((t) => t.tag)).toEqual(["asthma"]);
  });

  it("is empty when nothing is answered and appears in the summary", () => {
    expect(tagProgress(bank, new Map())).toEqual([]);
    const s = summarizeProgress(bank, [at("c1", true, 1), at("c2", true, 2), at("c3", false, 3)]);
    expect(s.tags.map((t) => t.tag)).toEqual(["copd"]);
  });
});

describe("accuracy", () => {
  it("is 0 when nothing is answered", () => {
    expect(accuracy({ answered: 0, correct: 0 })).toBe(0);
    expect(accuracy({ answered: 4, correct: 3 })).toBe(0.75);
  });
});
