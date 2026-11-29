import { describe, expect, it } from "vitest";
import { checkAnswer } from "./answer";
import { sortOptions } from "./order";
import {
  editorPlaceholderProblems,
  explanationTemplate,
  fillPlaceholders,
  hasBlanks,
  toBoxNumbers,
  toFileLetters,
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
  it("lists the correct answer first, then each other option, by box number, without an 'Answer' prefix (24.9)", () => {
    expect(explanationTemplate(["A", "B", "C", "D"], "B")).toBe(
      [
        "\\correct is correct because ______",
        "\\answer1 is wrong because ______",
        "\\answer3 is wrong because ______",
        "\\answer4 is wrong because ______",
      ].join("\n\n"),
    );
  });

  it("shows students a plain letter at the start of each line", () => {
    const shown = fillPlaceholders(toFileLetters(explanationTemplate(["A", "B", "C", "D"], "B")), "B");
    expect(shown.split("\n\n")[0]).toBe("B is correct because ______");
    expect(shown.split("\n\n")[1]).toBe("A is wrong because ______");
  });

  it("is recognised as untouched until the writer edits it", () => {
    const t = explanationTemplate(["A", "B", "C", "D", "E"], "");
    expect(isUntouchedTemplate(t)).toBe(true);
    expect(isUntouchedTemplate("")).toBe(true);
    expect(isUntouchedTemplate(t.replace("______", "it lowers risk"))).toBe(false);
  });

  it("also recognises an untouched template in the older 'Answer …' wording (before 24.9)", () => {
    const old = ["Answer \\correct is correct because ______", "Answer \\answer2 is wrong because ______"].join("\n\n");
    expect(isUntouchedTemplate(old)).toBe(true);
    expect(isUntouchedTemplate(old.replace("______", "it lowers risk"))).toBe(false);
  });
});

describe("hasBlanks (24.6)", () => {
  it("is true for a new question's starting explanation, false once every blank is filled", () => {
    expect(hasBlanks(explanationTemplate(["A", "B", "C", "D"], ""))).toBe(true);
    expect(hasBlanks("\\correct is correct because it's first line.\n\n\\answer2 is wrong because ______")).toBe(true);
    expect(hasBlanks("\\correct is correct because it's first line. \\answer2 is too slow.")).toBe(false);
    expect(hasBlanks("")).toBe(false);
  });
});

describe("box numbers in the editor (task 19.2)", () => {
  it("converts box numbers to file letters and back", () => {
    const editor = "Answer \\correct is right. \\answer1 and \\answer5 are wrong.";
    const file = "Answer \\correct is right. \\answerA and \\answerE are wrong.";
    expect(toFileLetters(editor)).toBe(file);
    expect(toBoxNumbers(file)).toBe(editor);
    expect(toBoxNumbers(toFileLetters(editor))).toBe(editor);
  });

  it("leaves anything that isn't a valid placeholder alone", () => {
    expect(toFileLetters("\\answer6 \\answer12 \\answerA \\correctly")).toBe("\\answer6 \\answer12 \\answerA \\correctly");
    expect(toBoxNumbers("\\answerF \\answerAB \\answer1")).toBe("\\answerF \\answerAB \\answer1");
  });

  it("accepts box numbers for filled boxes only", () => {
    expect(editorPlaceholderProblems("\\correct \\answer1 \\answer4", [1, 2, 3, 4])).toEqual([]);
    expect(editorPlaceholderProblems("\\answer5", [1, 2, 3, 4])).toEqual([
      "The explanation refers to \\answer5, but option 5 is empty.",
    ]);
  });

  it("rejects letters and typos in the editor, pointing to box numbers", () => {
    const problems = editorPlaceholderProblems("\\answerB \\answer6 \\Correct", [1, 2, 3, 4]);
    expect(problems).toHaveLength(3);
    for (const p of problems) expect(p).toContain("\\answer1 to \\answer5");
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
