import { describe, expect, it } from "vitest";
import { answerKeyOf, checkAnswer, isOptionOf, revealFromKey } from "./answer";
import type { Question } from "./types";

const question = {
  id: "test-question-001",
  options: { A: "One", B: "Two", C: "Three", D: "Four" },
  answer: "C",
  explanation: "Because three.",
  references: [],
  location: "UK",
  exam: "UKMLA",
  difficulty_estimate: 2,
} as unknown as Question;

describe("checkAnswer", () => {
  it("marks the right option correct and reveals the explanation", () => {
    expect(checkAnswer(question, "C")).toMatchObject({
      correct: true,
      chosen: "C",
      answer: "C",
      explanation: "Because three.",
    });
  });

  it("marks another option incorrect and still names the answer", () => {
    expect(checkAnswer(question, "A")).toMatchObject({ correct: false, chosen: "A", answer: "C" });
  });

  it.each(["E", "c", "", "AB", "toString", "__proto__", null, undefined, 3])("rejects %j", (chosen) => {
    expect(checkAnswer(question, chosen)).toBeNull();
    expect(isOptionOf(question, chosen)).toBe(false);
  });
});

describe("each option's reason (26.5)", () => {
  it("is revealed with placeholders filled in", () => {
    const q = { ...question, option_explanations: { A: "Not \\correct.", C: "\\answerC fits." } } as Question;
    expect(checkAnswer(q, "A")?.optionExplanations).toEqual({ A: "Not C.", C: "C fits." });
  });

  it("is absent for older questions", () => {
    expect(checkAnswer(question, "A")).not.toHaveProperty("optionExplanations");
  });
});

describe("instant reveal from the answer key (33.8)", () => {
  it("gives exactly what the server's check gives, for every option", () => {
    const key = answerKeyOf(question);
    for (const letter of ["A", "B", "C", "D"] as const) {
      expect(revealFromKey(key, letter)).toEqual(checkAnswer(question, letter));
    }
  });
});
