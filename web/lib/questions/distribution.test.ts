import { describe, expect, it } from "vitest";
import { answerDistribution, followRenames, MIN_RESPONSES, parseRenames, wholePercents } from "./distribution";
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

describe("followRenames (minor edits keep the counts)", () => {
  const texts = (o: [OptionLetter, string][]) => o.map(([, t]) => t);

  it("carries answers through a minor edit that rewords an option", () => {
    // Version 1 had "Warfrin"; a minor edit (version 2) fixed it to "Warfarin".
    const counts = [
      { chosen_text: "Warfrin", version: 1, people: 4 },
      { chosen_text: "Warfarin", version: 2, people: 2 },
      { chosen_text: "Apixaban", version: 1, people: 3 },
    ];
    const followed = followRenames(counts, [{ version: 2, renames: [{ from: "Warfrin", to: "Warfarin" }] }], texts(options));
    const d = answerDistribution(options, followed);
    expect(d.total).toBe(9);
    expect(d.percents).toEqual({ A: 33, B: 0, C: 0, D: 67 });
  });

  it("starts a reworded option from zero after a normal edit (no renames recorded)", () => {
    const counts = [
      { chosen_text: "Warfrin", version: 1, people: 4 },
      { chosen_text: "Apixaban", version: 1, people: 6 },
    ];
    const d = answerDistribution(options, followRenames(counts, [], texts(options)));
    expect(d.total).toBe(6);
    expect(d.percents).toEqual({ A: 100, B: 0, C: 0, D: 0 });
  });

  it("ignores renames from before the answer was given", () => {
    // Someone answered "Heparin" at version 3; the rename Heparin -> X happened at version 2.
    const counts = [{ chosen_text: "Heparin", version: 3, people: 5 }];
    const followed = followRenames(counts, [{ version: 2, renames: [{ from: "Heparin", to: "X" }] }], texts(options));
    expect(followed).toEqual([{ chosen_text: "Heparin", people: 5 }]);
  });

  it("follows a chain of minor edits in order, and swaps within one edit", () => {
    const current = ["Alpha", "Beta", "Gamma", "Delta 2"];
    const edits = [
      { version: 3, renames: [{ from: "Delta 1", to: "Delta 2" }] },
      { version: 2, renames: [{ from: "Delta", to: "Delta 1" }] },
      { version: 4, renames: [{ from: "Alpha", to: "Beta" }, { from: "Beta", to: "Alpha" }] },
    ];
    const counts = [
      { chosen_text: "Delta", version: 1, people: 2 },
      { chosen_text: "Alpha", version: 1, people: 3 },
    ];
    expect(followRenames(counts, edits, current)).toEqual([
      { chosen_text: "Delta 2", people: 2 },
      { chosen_text: "Beta", people: 3 },
    ]);
  });

  it("falls back to the latest text still in use (for example after a revert)", () => {
    // Version 2 (minor) renamed Warfrin -> Warfarin; an admin then reverted to "Warfrin".
    const current = ["Apixaban", "Aspirin", "Heparin", "Warfrin"];
    const counts = [{ chosen_text: "Warfrin", version: 1, people: 4 }];
    const followed = followRenames(counts, [{ version: 2, renames: [{ from: "Warfrin", to: "Warfarin" }] }], current);
    expect(followed).toEqual([{ chosen_text: "Warfrin", people: 4 }]);
  });
});

describe("parseRenames", () => {
  it("keeps well-formed pairs and drops anything else", () => {
    expect(parseRenames([{ from: "a", to: "b" }, { from: 1, to: "c" }, null, "x"])).toEqual([{ from: "a", to: "b" }]);
    expect(parseRenames(null)).toEqual([]);
    expect(parseRenames({ from: "a", to: "b" })).toEqual([]);
  });
});
