import { describe, expect, it } from "vitest";
import { mySummary } from "./my-summary";

const q = (...tags: string[]) => ({ tags });

describe("mySummary (24.11)", () => {
  it("counts every question and the top 5 tags, most used first, ties alphabetical", () => {
    const s = mySummary([
      q("paediatrics", "asthma"),
      q("paediatrics", "bronchiolitis"),
      q("paediatrics", "croup", "needs-reference"),
      q("cardiovascular", "af"),
      q("cardiovascular", "heart-failure"),
      q("zoology"),
    ]);
    expect(s.total).toBe(6);
    expect(s.topTags).toEqual([
      { tag: "paediatrics", count: 3 },
      { tag: "cardiovascular", count: 2 },
      { tag: "af", count: 1 },
      { tag: "asthma", count: 1 },
      { tag: "bronchiolitis", count: 1 },
    ]);
  });

  it("shows fewer than 5 when fewer tags are used, and leaves out automatic and hidden tags", () => {
    const s = mySummary([q("paediatrics", "needs-reference"), q("paediatrics", "flag-for-deletion")]);
    expect(s).toEqual({ total: 2, topTags: [{ tag: "paediatrics", count: 2 }] });
  });

  it("is empty when you haven't written anything, and copes with content missing its tags", () => {
    expect(mySummary([])).toEqual({ total: 0, topTags: [] });
    expect(mySummary([{} as { tags: string[] }])).toEqual({ total: 1, topTags: [] });
  });
});
