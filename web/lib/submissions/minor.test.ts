import { describe, expect, it } from "vitest";
import { minorEditProblems, optionRenames } from "./minor";

const base = {
  options: { A: "Amoxicillin", B: "Clarithromycin", C: "Doxycycline", D: "Flucloxacillin" },
  answer: "A",
};

describe("minorEditProblems", () => {
  it("allows rewording options and keeping the answer", () => {
    const input = { options: { ...base.options, B: "Clarithromycin " , C: "Doxycyline fixed" }, answer: "A" };
    expect(minorEditProblems(base, input)).toEqual([]);
  });

  it("ignores empty boxes and whitespace", () => {
    expect(minorEditProblems(base, { options: { ...base.options, E: "  " }, answer: "A" })).toEqual([]);
  });

  it("refuses a change of correct answer", () => {
    expect(minorEditProblems(base, { options: base.options, answer: "B" })).toEqual([
      expect.stringContaining("can't change the correct answer"),
    ]);
  });

  it("refuses adding or removing an option", () => {
    const added = { options: { ...base.options, E: "Nitrofurantoin" }, answer: "A" };
    const removed = { options: { A: "Amoxicillin", B: "Clarithromycin", C: "Doxycycline", D: "" }, answer: "A" };
    expect(minorEditProblems(base, added)).toEqual([expect.stringContaining("add or remove")]);
    expect(minorEditProblems(base, removed)).toEqual([expect.stringContaining("add or remove")]);
  });
});

describe("optionRenames", () => {
  it("lists only options whose text changed, trimmed, by form box", () => {
    const input = { options: { ...base.options, B: " Clarithromycin ", C: "Doxycycline 100 mg" } };
    expect(optionRenames(base, input)).toEqual([{ from: "Doxycycline", to: "Doxycycline 100 mg" }]);
  });

  it("is empty when nothing changed", () => {
    expect(optionRenames(base, { options: base.options })).toEqual([]);
  });
});

describe("changing only an option's reason (26.5)", () => {
  it("is still a minor edit, with no renames, so the answer bars are unaffected", () => {
    const base = { options: { A: "One", B: "Two", C: "Three", D: "Four" }, answer: "B" };
    const input = {
      options: { A: "One", B: "Two", C: "Three", D: "Four", E: "" },
      answer: "B",
      optionExplanations: { A: "Now with a reason", B: "", C: "", D: "", E: "" },
    };
    expect(minorEditProblems(base, input)).toEqual([]);
    expect(optionRenames(base, input)).toEqual([]);
  });
});
