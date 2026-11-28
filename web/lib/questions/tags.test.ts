import { describe, expect, it } from "vitest";
import type { Question } from "./types";
import { cleanTags, normaliseTag, parseTags, suggestTags, tagCounts, tagLabel, tagProblems } from "./tags";

const q = (id: string, tags: string[]) => ({ id, tags }) as Question;

describe("normaliseTag and parseTags", () => {
  it("makes lower-case kebab-case and drops what's left empty", () => {
    expect(normaliseTag("  Heart Failure ")).toBe("heart-failure");
    expect(normaliseTag("a--b")).toBe("a-b");
    expect(normaliseTag("!!")).toBe("");
    expect(parseTags("Heart Failure, ECG,  , !!, a--b")).toEqual(["heart-failure", "ecg", "a-b"]);
  });
});

describe("cleanTags and tagProblems", () => {
  it("removes duplicates and automatic tags", () => {
    expect(cleanTags(["Asthma", "asthma", "needs-reference", ""])).toEqual(["asthma"]);
  });

  it("needs 1 to 5 tags", () => {
    expect(tagProblems([])).toHaveLength(1);
    expect(tagProblems(["a"])).toEqual([]);
    expect(tagProblems(["a", "b", "c", "d", "e"])).toEqual([]);
    expect(tagProblems(["a", "b", "c", "d", "e", "f"]).join()).toMatch(/at most 5/);
  });
});

describe("tagLabel", () => {
  it("reads well", () => {
    expect(tagLabel("emergency-medicine")).toBe("Emergency medicine");
    expect(tagLabel("paediatrics")).toBe("Paediatrics");
    expect(tagLabel("upper-gi-bleeding")).toBe("Upper GI bleeding");
    expect(tagLabel("ecg")).toBe("ECG");
  });
});

describe("tagCounts", () => {
  it("counts each question once per tag, most used first, then alphabetical", () => {
    const counts = tagCounts([q("a", ["asthma", "respiratory"]), q("b", ["respiratory", "copd"]), q("c", ["copd"])]);
    expect(counts).toEqual([
      { tag: "copd", count: 2 },
      { tag: "respiratory", count: 2 },
      { tag: "asthma", count: 1 },
    ]);
  });
});

describe("suggestTags", () => {
  const counts = [
    { tag: "prescribing", count: 9 },
    { tag: "emergency-medicine", count: 8 },
    { tag: "paediatric-surgery", count: 1 },
    { tag: "paediatrics", count: 3 },
    { tag: "needs-reference", count: 5 },
    { tag: "drug-interactions", count: 3 },
  ];

  it("puts tags starting with the text first, then word matches, then others, most used first", () => {
    expect(suggestTags(counts, "paed", []).map((c) => c.tag)).toEqual(["paediatrics", "paediatric-surgery"]);
    expect(suggestTags(counts, "med", []).map((c) => c.tag)).toEqual(["emergency-medicine"]);
    // No tag starts with "s"; "paediatric-surgery" has a word starting with it; the rest contain it.
    expect(suggestTags(counts, "s", []).map((c) => c.tag)).toEqual([
      "paediatric-surgery",
      "prescribing",
      "drug-interactions",
      "paediatrics",
    ]);
  });

  it("leaves out chosen and automatic tags, and shows the most used for an empty box", () => {
    expect(suggestTags(counts, "", ["prescribing"]).map((c) => c.tag)).toEqual([
      "emergency-medicine",
      "drug-interactions",
      "paediatrics",
      "paediatric-surgery",
    ]);
  });

  it("treats spaces as hyphens and respects the limit", () => {
    expect(suggestTags(counts, "Emergency M", []).map((c) => c.tag)).toEqual(["emergency-medicine"]);
    expect(suggestTags(counts, "", [], 2)).toHaveLength(2);
  });
});
