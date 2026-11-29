import { describe, expect, it } from "vitest";
import type { Question } from "./types";
import {
  cleanTags,
  filterTags,
  normaliseTag,
  parseTags,
  replaceTag,
  resolveTag,
  suggestTags,
  tagCounts,
  tagDescriptionProblems,
  tagLabel,
  tagProblems,
} from "./tags";
import { tagsOf } from "./topics";

const q =(id: string, tags: string[]) => ({ id, tags }) as Question;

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

  it("never lists flag-for-deletion, so it's in no tag list, Top tags or suggestion (24.8)", () => {
    const counts = tagCounts([q("a", ["asthma", "flag-for-deletion"]), q("b", ["flag-for-deletion"])]);
    expect(counts).toEqual([{ tag: "asthma", count: 1 }]);
    expect(suggestTags(counts, "flag", []).map((s) => s.tag)).toEqual([]);
    expect(tagsOf(q("a", ["asthma", "flag-for-deletion"])).map((t) => t.tag)).toEqual(["asthma"]);
    // It stays on the question when saved, so the request reaches an admin.
    expect(cleanTags(["asthma", "flag-for-deletion"])).toEqual(["asthma", "flag-for-deletion"]);
  });
});

describe("tagDescriptionProblems (20.7)", () => {
  it("allows up to 300 characters, and empty (which clears it)", () => {
    expect(tagDescriptionProblems("")).toEqual([]);
    expect(tagDescriptionProblems("x".repeat(300))).toEqual([]);
    expect(tagDescriptionProblems("x".repeat(301))).toHaveLength(1);
  });
});

describe("tag synonyms (20.6)", () => {
  const synonyms = [{ from: "af", to: "atrial-fibrillation" }];

  it("saves a merged synonym as its main tag, without duplicates", () => {
    expect(resolveTag("af", synonyms)).toBe("atrial-fibrillation");
    expect(resolveTag("copd", synonyms)).toBe("copd");
    expect(cleanTags(["AF", "atrial-fibrillation", "copd"], synonyms)).toEqual(["atrial-fibrillation", "copd"]);
  });

  it("replaces a tag in place, keeping order and dropping duplicates", () => {
    expect(replaceTag(["af", "cardiovascular", "atrial-fibrillation"], "af", "atrial-fibrillation")).toEqual([
      "atrial-fibrillation",
      "cardiovascular",
    ]);
  });

  it("suggests the main tag when a synonym is typed, and never the synonym itself", () => {
    const counts = [
      { tag: "atrial-fibrillation", count: 3 },
      { tag: "af", count: 1 },
      { tag: "afterload", count: 1 },
    ];
    const s = suggestTags(counts, "af", [], 8, synonyms);
    expect(s[0]).toEqual({ tag: "atrial-fibrillation", count: 3, via: "af" });
    expect(s.map((x) => x.tag)).toEqual(["atrial-fibrillation", "afterload"]);
  });
});

describe("filterTags", () => {
  const rows = [
    { tag: "emergency-medicine", label: "Emergency medicine", count: 8 },
    { tag: "upper-gi-bleeding", label: "Upper GI bleeding", count: 1 },
    { tag: "asthma", label: "Asthma", count: 1 },
  ];

  it("matches the tag or its label, keeping the order", () => {
    expect(filterTags(rows, "")).toEqual(rows);
    expect(filterTags(rows, "Emergency M").map((r) => r.tag)).toEqual(["emergency-medicine"]);
    expect(filterTags(rows, "gi bl").map((r) => r.tag)).toEqual(["upper-gi-bleeding"]);
    expect(filterTags(rows, "ma").map((r) => r.tag)).toEqual(["asthma"]);
    expect(filterTags(rows, "zzz")).toEqual([]);
    // Descriptions are searched too (20.7).
    const described = [{ tag: "af", label: "AF", description: "Atrial fibrillation and its anticoagulation" }];
    expect(filterTags(described, "anticoag")).toHaveLength(1);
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
