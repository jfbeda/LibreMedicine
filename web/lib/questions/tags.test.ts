import { describe, expect, it } from "vitest";
import type { Question } from "./types";
import { addTag, MAX_TAGS, normaliseTag, suggestTags, tagCounts, tagLabel, tagProblems } from "./tags";

describe("normaliseTag", () => {
  it("turns free text into a kebab-case tag", () => {
    expect(normaliseTag("  Heart Failure ")).toBe("heart-failure");
    expect(normaliseTag("COPD/asthma")).toBe("copd-asthma");
    expect(normaliseTag("--Acute  care--")).toBe("acute-care");
  });

  it("returns nothing for text with no letters or digits", () => {
    expect(normaliseTag(" -- ")).toBe("");
    expect(normaliseTag("")).toBe("");
  });
});

describe("addTag", () => {
  it("adds a normalised tag", () => {
    expect(addTag(["asthma"], "Acute Care")).toEqual({ tags: ["asthma", "acute-care"] });
  });

  it("refuses duplicates, empty text and the automatic needs-reference tag", () => {
    expect(addTag(["asthma"], "Asthma").error).toMatch(/already added/);
    expect(addTag([], "  ").error).toMatch(/letter or digit/);
    expect(addTag([], "Needs reference").error).toMatch(/automatically/);
  });

  it(`stops at ${MAX_TAGS} tags`, () => {
    const five = ["a", "b", "c", "d", "e"];
    expect(addTag(five, "f")).toEqual({ tags: five, error: `You can add up to ${MAX_TAGS} tags.` });
  });

  it("refuses very long tags", () => {
    expect(addTag([], "x".repeat(41)).error).toMatch(/under 40/);
  });
});

describe("tagProblems", () => {
  it("accepts one to five valid tags", () => {
    expect(tagProblems(["paediatrics"])).toEqual([]);
    expect(tagProblems(["a", "b", "c", "d", "e"])).toEqual([]);
  });

  it("needs at least one tag and at most five", () => {
    expect(tagProblems([])).toEqual([expect.stringMatching(/at least one tag/)]);
    expect(tagProblems(["a", "b", "c", "d", "e", "f"])).toEqual([expect.stringMatching(/at most 5/)]);
  });

  it("flags badly formed, duplicate and automatic tags", () => {
    expect(tagProblems(["Bad Tag"]).join()).toMatch(/lower-case/);
    expect(tagProblems(["asthma", "asthma"]).join()).toMatch(/only be added once/);
    expect(tagProblems(["needs-reference"]).join()).toMatch(/automatically/);
  });
});

const q = (id: string, tags: string[]) => ({ id, tags }) as unknown as Question;

describe("tagCounts", () => {
  it("counts each tag once per question, most used first, ties alphabetical", () => {
    const counts = tagCounts([q("1", ["asthma", "respiratory"]), q("2", ["respiratory", "copd", "copd"]), q("3", ["ecg"])]);
    expect(counts).toEqual([
      { tag: "respiratory", count: 2 },
      { tag: "asthma", count: 1 },
      { tag: "copd", count: 1 },
      { tag: "ecg", count: 1 },
    ]);
  });
});

describe("suggestTags", () => {
  const counts = [
    { tag: "prescribing", count: 11 },
    { tag: "paediatrics", count: 4 },
    { tag: "needs-reference", count: 3 },
    { tag: "paediatric-surgery", count: 1 },
    { tag: "drug-interactions", count: 3 },
  ];

  it("shows the most used tags when nothing is typed, without automatic or chosen tags", () => {
    expect(suggestTags("", counts, ["prescribing"]).map((c) => c.tag)).toEqual([
      "paediatrics",
      "drug-interactions",
      "paediatric-surgery",
    ]);
  });

  it("puts tags starting with the text first, then tags containing it", () => {
    expect(suggestTags("paed", counts, []).map((c) => c.tag)).toEqual(["paediatrics", "paediatric-surgery"]);
    // None start with "dr" except drug-interactions; "in" only appears inside tags.
    expect(suggestTags("dr", counts, []).map((c) => c.tag)).toEqual(["drug-interactions"]);
    expect(suggestTags("in", counts, []).map((c) => c.tag)).toEqual(["prescribing", "drug-interactions"]);
  });

  it("normalises the typed text", () => {
    expect(suggestTags("Drug Inter", counts, []).map((c) => c.tag)).toEqual(["drug-interactions"]);
  });
});

describe("tagLabel", () => {
  it("uses featured specialty labels, otherwise a readable version of the tag", () => {
    expect(tagLabel("emergency-medicine")).toBe("Emergency medicine");
    expect(tagLabel("drug-interactions")).toBe("Drug interactions");
    expect(tagLabel("ecg")).toBe("Ecg");
  });
});
