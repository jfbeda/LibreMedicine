import { describe, expect, it } from "vitest";
import { checkAnswer } from "./answer";
import { sortOptions } from "./order";
import {
  explanationTemplate,
  fillPlaceholders,
  isUntouchedTemplate,
  placeholderProblems,
  remapPlaceholders,
} from "./placeholders";
import type { Question } from "./types";

describe("fillPlaceholders", () => {
  it("replaces \\correct and \\answerX with letters", () => {
    expect(fillPlaceholders("Answer \\correct is right; \\answerA and \\answerD are wrong.", "B")).toBe(
      "Answer B is right; A and D are wrong.",
    );
  });

  it("uses the display mapping when given", () => {
    expect(fillPlaceholders("\\correct, not \\answerA", "B", { A: "C", B: "A" })).toBe("A, not C");
  });

  it("leaves look-alikes and unknown tokens alone", () => {
    expect(fillPlaceholders("\\answerAB \\answerF \\correctly", "A")).toBe("\\answerAB \\answerF \\correctly");
  });

  it("leaves \\correct as typed when no answer is chosen yet", () => {
    expect(fillPlaceholders("Answer \\correct", "")).toBe("Answer \\correct");
  });
});

describe("remapPlaceholders", () => {
  it("re-letters \\answerX and keeps \\correct", () => {
    expect(remapPlaceholders("\\correct \\answerA \\answerB", { A: "B", B: "A" })).toBe(
      "\\correct \\answerB \\answerA",
    );
  });
});

describe("placeholderProblems", () => {
  it("accepts valid placeholders", () => {
    expect(placeholderProblems("\\correct \\answerA \\answerD", ["A", "B", "C", "D"])).toEqual([]);
  });

  it("reports typos and options that don't exist, once each", () => {
    const problems = placeholderProblems("\\answer1 \\answerE \\answerE \\Correct", ["A", "B", "C", "D"]);
    expect(problems).toHaveLength(3);
    expect(problems.some((p) => p.includes("there is no option E"))).toBe(true);
    expect(problems.some((p) => p.includes("\\answer1"))).toBe(true);
    expect(problems.some((p) => p.includes("\\Correct"))).toBe(true);
  });
});

describe("explanationTemplate", () => {
  it("lists the correct answer first, then each other option", () => {
    expect(explanationTemplate(["A", "B", "C", "D"], "B")).toBe(
      [
        "Answer \\correct is correct because ______",
        "Answer \\answerA is wrong because ______",
        "Answer \\answerC is wrong because ______",
        "Answer \\answerD is wrong because ______",
      ].join("\n\n"),
    );
  });

  it("is recognised as untouched until the writer edits it", () => {
    const t = explanationTemplate(["A", "B", "C", "D", "E"], "");
    expect(isUntouchedTemplate(t)).toBe(true);
    expect(isUntouchedTemplate("")).toBe(true);
    expect(isUntouchedTemplate(t.replace("______", "it lowers risk"))).toBe(false);
  });
});

describe("placeholders through re-lettering and display", () => {
  const written = {
    id: "t-001",
    options: { A: "Warfarin", B: "Apixaban", C: "Heparin", D: "Aspirin" },
    answer: "B",
    explanation: "Answer \\correct is correct.\n\nAnswer \\answerA is wrong: warfarin is second line.",
    references: [],
    difficulty_estimate: 3,
  } as unknown as Question;

  it("still points at the same option text after sorting", () => {
    const { question } = sortOptions(written);
    // Warfarin moves from A to D, Apixaban (correct) from B to A.
    expect(question.explanation).toContain("\\answerD is wrong: warfarin");
    const reveal = checkAnswer(question, "A");
    expect(reveal?.explanation).toBe("Answer A is correct.\n\nAnswer D is wrong: warfarin is second line.");
    expect(question.options.D).toBe("Warfarin");
  });
});
