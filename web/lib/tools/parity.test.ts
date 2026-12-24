import { describe, expect, it } from "vitest";
import {
  PARITY_WEEKS,
  countParity,
  describePregnancy,
  explainPregnancy,
  formatParity,
  makeParityCase,
  parityPart,
  type PastPregnancy,
} from "./parity";

const birth = (weeks: number, babies: 1 | 2 | 3 = 1): PastPregnancy => ({ outcome: "live-birth", weeks, babies });
const loss = (outcome: PastPregnancy["outcome"], weeks: number): PastPregnancy => ({ outcome, weeks, babies: 1 });

describe("gravidity and parity (45.1)", () => {
  it("counts the current pregnancy in gravida only", () => {
    expect(countParity({ currentWeeks: 30, past: [] })).toEqual({ gravida: 1, a: 0, b: 0 });
    expect(countParity({ currentWeeks: 39, past: [birth(40)] })).toEqual({ gravida: 2, a: 1, b: 0 });
  });

  it("puts losses before 24 weeks in the second number, births from 24 weeks in the first", () => {
    const h = {
      currentWeeks: 12,
      past: [birth(39), loss("miscarriage", 8), loss("ectopic", 7), loss("stillbirth", 30), loss("termination", 10)],
    };
    expect(countParity(h)).toEqual({ gravida: 6, a: 2, b: 3 });
    expect(formatParity(countParity(h))).toBe("G6 P2+3");
  });

  it("counts twins once in gravida and once in parity", () => {
    expect(countParity({ currentWeeks: null, past: [birth(35, 2)] })).toEqual({ gravida: 1, a: 1, b: 0 });
    expect(explainPregnancy(birth(35, 2))).toContain("Twins count as one pregnancy and one birth");
  });

  it("draws the line at exactly 24 weeks", () => {
    expect(parityPart(birth(PARITY_WEEKS))).toBe("a");
    expect(parityPart(loss("miscarriage", PARITY_WEEKS - 1))).toBe("b");
    expect(explainPregnancy(birth(22))).toContain("Some count a live birth before 24 weeks");
  });

  it("describes pregnancies in words", () => {
    expect(describePregnancy(birth(34, 2))).toBe("twins born at 34 weeks");
    expect(describePregnancy(loss("ectopic", 7))).toBe("an ectopic pregnancy treated at 7 weeks");
  });
});

describe("parity practice cases (45.1)", () => {
  it("gives the answer the counting rules give, with one line per past pregnancy", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const c = makeParityCase(seed * 104729);
      expect(c.answer).toEqual(countParity(c.history));
      expect(c.lines).toHaveLength(c.history.past.length);
      expect(c.answer.gravida).toBeGreaterThan(0);
    }
  });

  it("keeps clear of the 24-week line and of live births before it", () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const p of makeParityCase(seed).history.past) {
        expect(Math.abs(p.weeks - PARITY_WEEKS)).toBeGreaterThanOrEqual(2);
        if (p.outcome === "live-birth" || p.outcome === "stillbirth") expect(p.weeks).toBeGreaterThan(PARITY_WEEKS);
      }
    }
  });

  it("is the same case for the same seed, and covers both parts of parity", () => {
    expect(makeParityCase(7)).toEqual(makeParityCase(7));
    const cases = Array.from({ length: 200 }, (_, i) => makeParityCase(i + 1));
    expect(cases.some((c) => c.answer.a > 0 && c.answer.b > 0)).toBe(true);
    expect(cases.some((c) => c.history.currentWeeks === null)).toBe(true);
    expect(cases.some((c) => c.history.past.some((p) => p.babies === 2))).toBe(true);
  });
});
