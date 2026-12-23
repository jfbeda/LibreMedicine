import { describe, expect, it } from "vitest";
import {
  BISHOP_MAX,
  bishopItems,
  bishopMeaning,
  bishopTotal,
  dilatationPoints,
  effacementPoints,
  lengthPoints,
  makeBishopCase,
  stationPoints,
} from "./bishop";

describe("Bishop's score (43.3)", () => {
  it("scores each finding", () => {
    expect([0, 1, 2, 3, 4, 5, 8].map(dilatationPoints)).toEqual([0, 1, 1, 2, 2, 3, 3]);
    expect([4, 3.5, 2.5, 1.5, 0.5].map(lengthPoints)).toEqual([0, 0, 1, 2, 3]);
    expect([20, 30, 40, 50, 60, 70, 80, 100].map(effacementPoints)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect([-3, -2, -1, 0, 1, 2].map(stationPoints)).toEqual([0, 1, 2, 2, 3, 3]);
  });

  it("has a maximum of 13 in both versions", () => {
    for (const v of ["modified", "original"] as const) {
      expect(bishopItems(v).reduce((sum, item) => sum + item.options.length - 1, 0)).toBe(BISHOP_MAX);
    }
    expect(bishopItems("modified")[1].name).toBe("Cervical length");
    expect(bishopItems("original")[1].name).toBe("Effacement");
  });

  it("calls above 6 favourable", () => {
    expect(bishopMeaning(7).favourable).toBe(true);
    expect(bishopMeaning(6).favourable).toBe(false);
  });

  it("makes cases whose total matches, with both favourable and unfavourable ones", () => {
    for (const v of ["modified", "original"] as const) {
      const seen = new Set<boolean>();
      for (let seed = 1; seed <= 200; seed++) {
        const c = makeBishopCase(seed, v);
        expect(c.total).toBe(bishopTotal(c.points));
        expect(c.total).toBeLessThanOrEqual(BISHOP_MAX);
        expect(c.text).toMatch(v === "modified" ? / cm long/ : /% effaced/);
        seen.add(bishopMeaning(c.total).favourable);
      }
      expect(seen).toEqual(new Set([true, false]));
    }
  });

  it("is the same case for the same seed", () => {
    expect(makeBishopCase(3)).toEqual(makeBishopCase(3));
  });
});
