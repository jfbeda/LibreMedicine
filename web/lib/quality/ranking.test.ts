import { describe, expect, it } from "vitest";
import { seededRandom } from "@/lib/practice/select";
import {
  HIDE_MIN_RATINGS,
  LESS_MIN_RATINGS,
  NEW_QUESTION_SCORE,
  practiceWeight,
  rankQuestions,
  rankScore,
  visibilityOf,
  weightedShuffle,
} from "./ranking";

describe("visibilityOf", () => {
  it("is normal without enough ratings, however low", () => {
    expect(visibilityOf(undefined)).toBe("normal");
    expect(visibilityOf({ count: LESS_MIN_RATINGS - 1, meanStars: 1 })).toBe("normal");
  });

  it("shows consistently low-rated questions less, then hides them", () => {
    expect(visibilityOf({ count: LESS_MIN_RATINGS, meanStars: 2.4 })).toBe("less");
    expect(visibilityOf({ count: HIDE_MIN_RATINGS, meanStars: 1.8 })).toBe("hidden");
    expect(visibilityOf({ count: HIDE_MIN_RATINGS, meanStars: 2.4 })).toBe("less");
  });

  it("leaves well-rated questions alone", () => {
    expect(visibilityOf({ count: 100, meanStars: 4 })).toBe("normal");
  });

  it("respects an admin's keep-visible override", () => {
    expect(visibilityOf({ count: 50, meanStars: 1 }, true)).toBe("normal");
  });
});

describe("rankScore and rankQuestions", () => {
  it("puts new questions in the middle", () => {
    expect(rankScore(undefined)).toBe(NEW_QUESTION_SCORE);
    expect(rankScore({ count: 2, meanStars: 1 })).toBe(NEW_QUESTION_SCORE);
  });

  it("orders well-tested good questions first and poor ones last, with new ones between", () => {
    const stats = new Map([
      ["good", { count: 60, meanStars: 4.7 }],
      ["poor", { count: 40, meanStars: 1.5 }],
    ]);
    expect(rankQuestions([{ id: "poor" }, { id: "new" }, { id: "good" }], stats).map((q) => q.id)).toEqual([
      "good",
      "new",
      "poor",
    ]);
  });
});

describe("weightedShuffle", () => {
  it("drops zero-weight items and keeps the rest", () => {
    const out = weightedShuffle([1, 2, 3, 4], (n) => (n === 3 ? 0 : 1), seededRandom(5));
    expect(out.sort()).toEqual([1, 2, 4]);
  });

  it("tends to put low-weight items later", () => {
    let lightFirst = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const out = weightedShuffle(["heavy", "light"], (x) => (x === "light" ? 0.25 : 1), seededRandom(seed));
      if (out[0] === "light") lightFirst++;
    }
    // Expected share is 0.25 / 1.25 = 20%.
    expect(lightFirst).toBeGreaterThan(40);
    expect(lightFirst).toBeLessThan(130);
  });
});

describe("practiceWeight", () => {
  it("maps visibility to weight", () => {
    expect(practiceWeight("normal")).toBe(1);
    expect(practiceWeight("less")).toBeLessThan(1);
    expect(practiceWeight("hidden")).toBe(0);
  });
});
