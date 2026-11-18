import { describe, expect, it } from "vitest";
import { answerDistribution, MIN_RESPONSES, wholePercents } from "./distribution";
import type { OptionLetter } from "./types";

const options: [OptionLetter, string][] = [
  ["A", "Apixaban"],
  ["B", "Aspirin"],
  ["C", "Heparin"],
  ["D", "Warfarin"],
];

describe("wholePercents", () => {
  it("always adds up to 100", () => {
    expect(wholePercents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(wholePercents([2, 1, 0, 0])).toEqual([67, 33, 0, 0]);
    expect(wholePercents([7, 0, 0, 0])).toEqual([100, 0, 0, 0]);
  });

  it("gives zeros when nobody has answered", () => {
    expect(wholePercents([0, 0])).toEqual([0, 0]);
  });
});

describe("answerDistribution", () => {
  it("counts by option text, so it survives re-lettering", () => {
    const d = answerDistribution(options, [
      { chosen_text: "Warfarin", people: 2 },
      { chosen_text: "Apixaban", people: 6 },
      { chosen_text: "Aspirin", people: 2 },
    ]);
    expect(d).toEqual({ total: 10, percents: { A: 60, B: 20, C: 0, D: 20 } });
  });

  it("ignores answers for option text that no longer exists", () => {
    const d = answerDistribution(options, [
      { chosen_text: "Apixaban", people: 5 },
      { chosen_text: "Dabigatran (old option)", people: 9 },
    ]);
    expect(d.total).toBe(5);
    expect(d.percents.A).toBe(100);
  });

  it("shows no percentages below the minimum number of answers", () => {
    const d = answerDistribution(options, [{ chosen_text: "Apixaban", people: MIN_RESPONSES - 1 }]);
    expect(d).toEqual({ total: MIN_RESPONSES - 1, percents: {} });
  });
});
