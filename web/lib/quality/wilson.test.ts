import { describe, expect, it } from "vitest";
import { qualityScore, rankByQuality, starsToFraction, wilsonLowerBound } from "./wilson";

describe("wilsonLowerBound", () => {
  it("is 0 with no ratings", () => {
    expect(wilsonLowerBound(0, 0)).toBe(0);
  });

  it("matches the textbook value for 8 of 10 positive at 95%", () => {
    // p = 0.8, n = 10, z = 1.96 gives about 0.4902
    expect(wilsonLowerBound(8, 10)).toBeCloseTo(0.4902, 3);
  });

  it("stays between 0 and the observed proportion", () => {
    for (const [pos, n] of [
      [0, 5],
      [3, 7],
      [50, 60],
      [100, 100],
    ]) {
      const lb = wilsonLowerBound(pos, n);
      expect(lb).toBeGreaterThanOrEqual(0);
      expect(lb).toBeLessThanOrEqual(pos / n);
    }
  });

  it("rises with more evidence at the same proportion", () => {
    expect(wilsonLowerBound(80, 100)).toBeGreaterThan(wilsonLowerBound(8, 10));
  });

  it("rejects impossible input", () => {
    expect(() => wilsonLowerBound(5, 3)).toThrow();
    expect(() => wilsonLowerBound(-1, 3)).toThrow();
  });
});

describe("starsToFraction", () => {
  it("maps 1-5 stars onto 0-1", () => {
    expect(starsToFraction(1)).toBe(0);
    expect(starsToFraction(3)).toBe(0.5);
    expect(starsToFraction(5)).toBe(1);
  });
});

describe("qualityScore", () => {
  it("ranks forty ratings averaging 4.6 stars above a single 5-star rating (PLAN.md example)", () => {
    const one = qualityScore({ count: 1, meanStars: 5 });
    const forty = qualityScore({ count: 40, meanStars: 4.6 });
    expect(forty).toBeGreaterThan(one);
  });

  it("is 0 for an unrated question", () => {
    expect(qualityScore({ count: 0, meanStars: 0 })).toBe(0);
  });
});

describe("rankByQuality", () => {
  it("orders by score, then by id for ties", () => {
    const stats = new Map([
      ["b", { count: 40, meanStars: 4.6 }],
      ["a", { count: 1, meanStars: 5 }],
    ]);
    expect(rankByQuality([{ id: "c" }, { id: "a" }, { id: "b" }], stats).map((q) => q.id)).toEqual(["b", "a", "c"]);
  });
});
