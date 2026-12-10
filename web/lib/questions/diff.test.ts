import { describe, expect, it } from "vitest";
import { versionChanges, wordDiff } from "./diff";
import type { Question } from "./types";

describe("wordDiff (39.8)", () => {
  it("marks removed and added words, keeping the rest", () => {
    expect(wordDiff("Give oral prednisolone now", "Give IV hydrocortisone now")).toEqual([
      { kind: "same", text: "Give " },
      { kind: "removed", text: "oral prednisolone" },
      { kind: "added", text: "IV hydrocortisone" },
      { kind: "same", text: " now" },
    ]);
  });

  it("joins back into each version", () => {
    const before = "A 30-year-old has wheeze.\n\nWhat next?";
    const after = "A 32-year-old woman has wheeze.\n\nWhat is the next step?";
    const segments = wordDiff(before, after);
    const join = (keep: "added" | "removed") =>
      segments.filter((s) => s.kind !== keep).map((s) => s.text).join("");
    expect(join("added")).toBe(before);
    expect(join("removed")).toBe(after);
  });

  it("handles empty and identical texts", () => {
    expect(wordDiff("", "")).toEqual([]);
    expect(wordDiff("same", "same")).toEqual([{ kind: "same", text: "same" }]);
    expect(wordDiff("", "new")).toEqual([{ kind: "added", text: "new" }]);
    expect(wordDiff("old", "")).toEqual([{ kind: "removed", text: "old" }]);
  });
});

describe("versionChanges (39.8)", () => {
  const base = {
    stem: "Stem.",
    options: { A: "One", B: "Two" },
    answer: "A",
    explanation: "Because.",
    tags: ["asthma"],
    references: [{ title: "Guideline" }],
    author: "jack_beda",
  } as Partial<Question>;

  it("lists only the parts that changed", () => {
    const after = { ...base, options: { A: "One", B: "Three" }, tags: ["asthma", "acute"] } as Partial<Question>;
    expect(versionChanges(base, after).map((c) => c.label)).toEqual(["Option B", "Tags"]);
  });

  it("notices a new reference and a changed answer", () => {
    const after = {
      ...base,
      answer: "B",
      references: [{ title: "Guideline" }, { title: "BNF", year: 2026 }],
    } as Partial<Question>;
    const changes = versionChanges(base, after);
    expect(changes.map((c) => c.label)).toEqual(["Correct answer", "Reference 2"]);
    expect(changes[1].segments).toEqual([{ kind: "added", text: "BNF, 2026" }]);
  });

  it("finds nothing when versions are the same", () => {
    expect(versionChanges(base, { ...base })).toEqual([]);
  });
});
