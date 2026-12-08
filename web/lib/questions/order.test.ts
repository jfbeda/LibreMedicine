import { describe, expect, it } from "vitest";
import { loadQuestionsFromDir } from "./load";
import { compareNatural, optionsAreSorted, remapExplanation, sortOptions } from "./order";
import type { Question } from "./types";

describe("compareNatural", () => {
  it("ignores case and compares numbers as numbers", () => {
    const items = ["beta blocker", "10 mg", "Alpha", "2 mg", "alpha 2"];
    expect([...items].sort(compareNatural)).toEqual(["2 mg", "10 mg", "Alpha", "alpha 2", "beta blocker"]);
  });

  it("handles decimals", () => {
    expect(["1.5 mg", "0.5 mg", "1 mg"].sort(compareNatural)).toEqual(["0.5 mg", "1 mg", "1.5 mg"]);
  });
});

const q = {
  id: "t-001",
  options: { A: "Warfarin", B: "Apixaban", C: "Heparin", D: "Aspirin" },
  answer: "B",
  explanation: "Intro paragraph.\n\nA: warfarin is wrong.\n\nC: heparin is wrong.\n\nD: aspirin\nis wrong.",
} as unknown as Question;

describe("sortOptions", () => {
  it("sorts options, keeps the right answer, and relabels and reorders the explanation", () => {
    const { question, mapping } = sortOptions(q);
    expect(question.options).toEqual({ A: "Apixaban", B: "Aspirin", C: "Heparin", D: "Warfarin" });
    expect(question.options[question.answer]).toBe("Apixaban");
    expect(mapping).toEqual({ A: "D", B: "A", C: "C", D: "B" });
    expect(question.explanation).toBe(
      "Intro paragraph.\n\nB: aspirin\nis wrong.\n\nC: heparin is wrong.\n\nD: warfarin is wrong.",
    );
  });

  it("leaves an already-sorted question untouched", () => {
    const sorted = sortOptions(q).question;
    expect(sortOptions(sorted).question).toBe(sorted);
    expect(optionsAreSorted(sorted.options)).toBe(true);
    expect(optionsAreSorted(q.options)).toBe(false);
  });
});

describe("remapExplanation", () => {
  it("handles entries on consecutive lines (the seed questions' layout)", () => {
    const text = "Intro\nmore intro.\n\nA: first,\ncontinued.\nC: third.\nD: fourth.\n";
    const out = remapExplanation(text, { A: "D", B: "A", C: "B", D: "C", E: "E" });
    expect(out).toBe("Intro\nmore intro.\n\nB: third.\n\nC: fourth.\n\nD: first,\ncontinued.");
  });

  it("keeps text before the entries first and text after them last", () => {
    const out = remapExplanation("One.\n\nB: b.\n\nTwo.\n\nA: a.", {
      A: "B",
      B: "A",
      C: "C",
      D: "D",
      E: "E",
    });
    expect(out).toBe("One.\n\nA: b.\n\nB: a.\n\nTwo.");
  });
});

describe("the bank", () => {
  it("has every question's options in alphabetical order", async () => {
    const unsorted = (await loadQuestionsFromDir()).filter((x) => !optionsAreSorted(x.options)).map((x) => x.id);
    expect(unsorted).toEqual([]);
  });
});

describe("option explanations follow their options (26.5)", () => {
  it("are re-lettered with the options and the placeholders inside them", () => {
    const q = {
      id: "x-1",
      format_version: 1,
      stem: "S",
      options: { A: "Zebra", B: "Apple", C: "Mango", D: "Kiwi" },
      answer: "B",
      explanation: "\\correct.",
      option_explanations: { A: "Unlike \\answerB, wrong.", B: "Right." },
      tags: ["t"],
      references: [],
      author: "a",
      original_work: true,
    } as Question;
    const sorted = sortOptions(q).question;
    expect(sorted.option_explanations).toEqual({ A: "Right.", D: "Unlike \\answerA, wrong." });
    expect(sortOptions({ ...q, option_explanations: undefined }).question.option_explanations).toBeUndefined();
  });
});
