import { describe, expect, it } from "vitest";
import { answeredIds, previousAttemptNote } from "./answered";
import type { Attempt } from "./summary";

const a = (question_id: string, created_at: string, correct = true, chosen = "A"): Attempt => ({
  question_id,
  created_at,
  correct,
  chosen,
});

describe("answered questions (25.3)", () => {
  const attempts = [
    a("q-1", "2026-12-01T09:00:00Z", false),
    a("q-1", "2026-12-03T18:30:00Z", true),
    a("q-2", "2026-11-20T12:00:00Z"),
  ];

  it("knows which questions you've answered", () => {
    expect(answeredIds(attempts)).toEqual(new Set(["q-1", "q-2"]));
    expect(answeredIds([])).toEqual(new Set());
  });

  it("notes the latest date before you answer, without saying whether you were right", () => {
    const note = previousAttemptNote(attempts, "q-1");
    expect(note).toBe("You answered this before, on 3 Dec 2026.");
    for (const n of [note, previousAttemptNote([a("q-1", "2026-12-03T18:30:00Z", false)], "q-1")])
      expect(n).not.toMatch(/right|wrong|correct|incorrect|chose/i);
  });

  it("uses UK time for the date", () => {
    // 23:30 UTC on 30 June is already 1 July in London (BST).
    expect(previousAttemptNote([a("q-3", "2026-06-30T23:30:00Z")], "q-3")).toBe("You answered this before, on 1 Jul 2026.");
  });

  it("says nothing for a question you haven't answered", () => {
    expect(previousAttemptNote(attempts, "q-9")).toBeNull();
  });
});
