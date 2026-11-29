import { describe, expect, it } from "vitest";
import {
  answerDistribution,
  followRenames,
  MIN_RESPONSES,
  parseRenames,
  restoreRenames,
  wholePercents,
  type VersionRenames,
} from "./distribution";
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

describe("restoreRenames (22.2)", () => {
  // v1: the original. v2: a minor edit rewords "Aspirin" to "Aspirin 300 mg". v3 restores v1.
  const v1 = ["Apixaban", "Aspirin", "Heparin", "Warfarin"];
  const v2 = ["Apixaban", "Aspirin 300 mg", "Heparin", "Warfarin"];
  const minorV2: VersionRenames = { version: 2, renames: [{ from: "Aspirin", to: "Aspirin 300 mg" }] };

  it("records the reverse of the minor edit when restoring the version before it", () => {
    expect(restoreRenames({ version: 1, options: v1 }, v2, [minorV2])).toEqual([
      { from: "Aspirin 300 mg", to: "Aspirin" },
    ]);
  });

  it("counts answers from before the edit, between the edit and the restore, and after the restore", () => {
    const restoreV3: VersionRenames = { version: 3, renames: restoreRenames({ version: 1, options: v1 }, v2, [minorV2]) };
    const counts = [
      { chosen_text: "Aspirin", version: 1, people: 3 }, // before the minor edit
      { chosen_text: "Aspirin 300 mg", version: 2, people: 4 }, // between the edit and the restore
      { chosen_text: "Aspirin", version: 3, people: 2 }, // after the restore
      { chosen_text: "Heparin", version: 2, people: 1 },
    ];
    const followed = followRenames(counts, [minorV2, restoreV3], v1);
    const d = answerDistribution(
      v1.map((t, i) => [(["A", "B", "C", "D"] as OptionLetter[])[i], t]),
      followed,
    );
    expect(d.total).toBe(10);
    expect(d.percents).toEqual({ A: 0, B: 90, C: 10, D: 0 });
    // Without the restore's renames, the 4 answers given at version 2 would drop out.
    expect(answerDistribution([["B", "Aspirin"]], followRenames(counts, [minorV2], v1)).total).toBe(5);
  });

  it("restoring a version after the minor edit (undoing an undo) follows it forward again", () => {
    const restoreV3: VersionRenames = { version: 3, renames: [{ from: "Aspirin 300 mg", to: "Aspirin" }] };
    const renames = restoreRenames({ version: 2, options: v2 }, v1, [minorV2, restoreV3]);
    expect(renames).toEqual([{ from: "Aspirin", to: "Aspirin 300 mg" }]);
    const followed = followRenames(
      [
        { chosen_text: "Aspirin", version: 1, people: 1 },
        { chosen_text: "Aspirin 300 mg", version: 2, people: 1 },
        { chosen_text: "Aspirin", version: 3, people: 1 },
      ],
      [minorV2, restoreV3, { version: 4, renames }],
      v2,
    );
    expect(followed.every((c) => c.chosen_text === "Aspirin 300 mg")).toBe(true);
  });

  it("handles swapped wording", () => {
    const swap: VersionRenames = {
      version: 2,
      renames: [
        { from: "Aspirin", to: "Heparin" },
        { from: "Heparin", to: "Aspirin" },
      ],
    };
    expect(restoreRenames({ version: 1, options: v1 }, v1, [swap])).toEqual([
      { from: "Heparin", to: "Aspirin" },
      { from: "Aspirin", to: "Heparin" },
    ]);
  });

  it("records nothing for a restore of a normal edit, or when the number of options differs", () => {
    // A normal edit (no renames) reworded Aspirin: its answers started again, and still do.
    expect(restoreRenames({ version: 1, options: v1 }, v2, [])).toEqual([]);
    expect(restoreRenames({ version: 1, options: v1 }, [...v2, "Clopidogrel"], [minorV2])).toEqual([]);
  });

  it("ignores minor edits saved before the restored version, and wording a later normal edit changed", () => {
    expect(restoreRenames({ version: 2, options: v2 }, v2, [minorV2])).toEqual([]);
    // v3 (a normal edit) changed "Aspirin 300 mg" to "Aspirin 75 mg": nothing to follow back.
    const v3 = ["Apixaban", "Aspirin 75 mg", "Heparin", "Warfarin"];
    expect(restoreRenames({ version: 1, options: v1 }, v3, [minorV2])).toEqual([]);
  });
});
