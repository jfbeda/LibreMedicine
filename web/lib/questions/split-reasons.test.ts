import { describe, expect, it } from "vitest";
import { splitOptionLines } from "./split-reasons";
import type { OptionLetter } from "./types";

const ABCD: OptionLetter[] = ["A", "B", "C", "D"];

describe("splitOptionLines", () => {
  it("moves the older 'C:' lines, dropping the letter, and keeps the rest", () => {
    const text = [
      "This is anaphylaxis, so adrenaline comes first.",
      "",
      "A: Antihistamines only treat the skin.",
      "B: Steroids act too slowly.",
      "D: 1 mg IV is the arrest dose.",
      "It can cause arrhythmias.",
      "",
      "See the guideline for doses.",
    ].join("\n");
    expect(splitOptionLines(text, {}, ABCD, "C")).toEqual({
      explanation: "This is anaphylaxis, so adrenaline comes first.\n\nSee the guideline for doses.",
      reasons: {
        A: "Antihistamines only treat the skin.",
        B: "Steroids act too slowly.",
        D: "1 mg IV is the arrest dose.\nIt can cause arrhythmias.",
      },
      moved: ["A", "B", "D"],
    });
  });

  it("moves placeholder paragraphs whole, including \\correct and the old 'Answer' prefix", () => {
    const text = [
      "\\correct is correct because it treats shock.",
      "Answer \\answer1 is wrong because it's too slow.",
      "\\answer4 is wrong because ______",
    ].join("\n\n");
    const result = splitOptionLines(text, {}, ABCD, "C");
    expect(result?.reasons).toEqual({
      C: "\\correct is correct because it treats shock.",
      A: "Answer \\answer1 is wrong because it's too slow.",
      D: "\\answer4 is wrong because ______",
    });
    expect(result?.explanation).toBe("");
  });

  it("moves 'Answer C …' lines written with a bare letter", () => {
    expect(splitOptionLines("Answer B is wrong.", {}, ABCD, "A")?.reasons).toEqual({ B: "Answer B is wrong." });
  });

  it("adds to what's already in a box, and leaves other boxes alone", () => {
    const result = splitOptionLines("A: Also too slow.", { A: "Too slow.", B: "Kept." }, ABCD, "C");
    expect(result?.reasons).toEqual({ A: "Too slow.\n\nAlso too slow.", B: "Kept." });
  });

  it("leaves lines about empty option boxes in the explanation", () => {
    const result = splitOptionLines("E: There is no option 5.\n\nA: Wrong.", {}, ABCD, "B");
    expect(result?.explanation).toBe("E: There is no option 5.");
    expect(result?.moved).toEqual(["A"]);
  });

  it("returns null when there's nothing to move", () => {
    expect(splitOptionLines("Adrenaline first. Treat shock early \\cite{1}.", {}, ABCD, "C")).toBeNull();
    expect(splitOptionLines("", {}, ABCD, "C")).toBeNull();
    expect(splitOptionLines("\\correct is right.", {}, ABCD, "")).toBeNull();
  });
});
