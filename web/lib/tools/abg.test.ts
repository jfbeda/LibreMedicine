import { describe, expect, it } from "vitest";
import {
  PRACTICE_LABELS,
  abgInputProblems,
  anionGap,
  expectedHco3Respiratory,
  formatPressure,
  hendersonPH,
  interpretAbg,
  makeAbgCase,
  NORMAL,
  parseNumberField,
  referenceRange,
  toMmHg,
  type AbgInput,
} from "./abg";

/** A gas from PaCO2 (kPa) and bicarbonate, with the pH that fits them. */
function gas(kpa: number, hco3: number, extra: Partial<AbgInput> = {}): AbgInput {
  const paco2 = toMmHg(kpa, "kPa");
  return { pH: Math.round(hendersonPH(hco3, paco2) * 100) / 100, paco2, hco3, ...extra };
}

describe("ABG interpretation (43.1)", () => {
  it("reads a normal gas", () => {
    expect(interpretAbg(gas(5.3, 24)).label).toBe("normal");
  });

  it("finds a compensated metabolic acidosis with Winter's formula", () => {
    // HCO3 12 → expected PaCO2 26 ± 2 mmHg (about 3.5 kPa).
    expect(interpretAbg(gas(3.5, 12)).label).toBe("metabolic-acidosis");
    expect(interpretAbg(gas(5.0, 12)).label).toBe("mixed-metabolic-acidosis-respiratory-acidosis");
    expect(interpretAbg(gas(2.3, 10)).label).toBe("mixed-metabolic-acidosis-respiratory-alkalosis");
  });

  it("finds a metabolic alkalosis", () => {
    // HCO3 34 → expected PaCO2 44.8 ± 2 mmHg (about 6.0 kPa).
    expect(interpretAbg(gas(6.0, 34)).label).toBe("metabolic-alkalosis");
    expect(interpretAbg(gas(7.5, 34)).label).toBe("mixed-metabolic-alkalosis-respiratory-acidosis");
  });

  it("tells acute from chronic respiratory disorders", () => {
    // PaCO2 70 mmHg: acute HCO3 27, chronic 34.5.
    expect(expectedHco3Respiratory(70)).toEqual({ acute: 27, chronic: 34.5 });
    expect(interpretAbg(gas(9.3, 27)).label).toBe("respiratory-acidosis-acute");
    expect(interpretAbg(gas(9.3, 34)).label).toBe("respiratory-acidosis-chronic");
    expect(interpretAbg(gas(9.3, 42)).label).toBe("mixed-metabolic-alkalosis-respiratory-acidosis");
    expect(interpretAbg(gas(9.3, 22)).label).toBe("mixed-metabolic-acidosis-respiratory-acidosis");
    // PaCO2 25 mmHg: acute HCO3 21, chronic 16.5.
    expect(interpretAbg(gas(3.33, 21)).label).toBe("respiratory-alkalosis-acute");
    expect(interpretAbg(gas(3.33, 17)).label).toBe("respiratory-alkalosis-chronic");
    expect(interpretAbg(gas(3.33, 30)).label).toBe("mixed-metabolic-alkalosis-respiratory-alkalosis");
  });

  it("flags numbers that can't all be right", () => {
    expect(interpretAbg({ pH: 7.1, paco2: 40, hco3: 24 }).label).toBe("inconsistent");
    // PaCO2 typed in kPa but read as mmHg.
    expect(interpretAbg({ pH: 7.4, paco2: 5.3, hco3: 24 }).label).toBe("inconsistent");
  });

  it("works out the anion gap, corrected for albumin, and the delta ratio", () => {
    expect(anionGap(140, 100, 24)).toEqual({ gap: 16, corrected: undefined });
    expect(anionGap(140, 104, 24, 20).corrected).toBe(17);
    const high = interpretAbg(gas(3.5, 12, { na: 140, cl: 100 }));
    expect(high.anionGap?.gap).toBe(28);
    expect(high.anionGap?.high).toBe(true);
    expect(high.anionGap?.deltaRatio).toBeCloseTo(16 / 12);
    const normalGap = interpretAbg(gas(3.5, 12, { na: 140, cl: 118 }));
    expect(normalGap.anionGap?.high).toBe(false);
    expect(normalGap.steps.at(-1)?.text).toContain("normal anion gap");
  });

  it("comments on oxygen and respiratory failure", () => {
    const type2 = interpretAbg(gas(9.3, 34, { pao2: toMmHg(7, "kPa") }));
    expect(type2.oxygen?.text).toContain("type 2");
    const withO2 = interpretAbg(gas(5.3, 24, { pao2: 100, fio2: 0.21 }));
    // PAO2 = 0.21 × 713 − 40 ÷ 0.8 ≈ 99.7 mmHg, so the gradient is about 0.
    expect(withO2.oxygen?.text).toContain("A–a gradient");
  });

  it("writes pressures in either unit", () => {
    expect(formatPressure(40, "kPa")).toBe("5.3 kPa");
    expect(formatPressure(40, "mmHg")).toBe("40 mmHg");
  });

  it("catches values outside what a person could have", () => {
    expect(abgInputProblems({ pH: 7.4, paco2: 40, hco3: 24 })).toEqual([]);
    expect(abgInputProblems({ pH: 74, paco2: 40, hco3: 24 })).toHaveLength(1);
    expect(abgInputProblems({ pH: 7.4, paco2: 40, hco3: 24, fio2: 2 })).toHaveLength(1);
  });

  it("reads typed numbers", () => {
    expect(parseNumberField(" 7.32 ")).toBe(7.32);
    expect(parseNumberField("5,3")).toBe(5.3);
    expect(parseNumberField("")).toBeUndefined();
    expect(parseNumberField("abc")).toBeNaN();
  });
});

describe("ABG practice cases (43.1)", () => {
  it.each(PRACTICE_LABELS)("makes %s cases whose worked answer matches", (label) => {
    for (const unit of ["kPa", "mmHg"] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const c = makeAbgCase(seed * 7919, unit, label);
        expect(c.answer).toBe(label);
        expect(interpretAbg(c.input, unit).label).toBe(label);
      }
    }
  });

  it("keeps a normal gas's sodium and chloride inside their ranges (44.2)", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { input } = makeAbgCase(seed * 31, "kPa", "normal");
      expect(input.na).toBeGreaterThanOrEqual(NORMAL.na[0]);
      expect(input.na).toBeLessThanOrEqual(NORMAL.na[1]);
      expect(input.cl).toBeGreaterThanOrEqual(NORMAL.cl[0]);
      expect(input.cl).toBeLessThanOrEqual(NORMAL.cl[1]);
    }
  });

  it("gives reference ranges in the chosen unit (44.2)", () => {
    expect(referenceRange("pH", "kPa")).toBe("7.35–7.45");
    expect(referenceRange("paco2", "kPa")).toBe("4.7–6.0");
    expect(referenceRange("paco2", "mmHg")).toBe("35–45");
    expect(referenceRange("hco3", "mmHg")).toBe("22–26");
    expect(referenceRange("na", "kPa")).toBe("135–145");
    expect(referenceRange("cl", "kPa")).toBe("95–108");
  });

  it("is the same case for the same seed, and varies between seeds", () => {
    expect(makeAbgCase(42)).toEqual(makeAbgCase(42));
    const answers = new Set(Array.from({ length: 200 }, (_, i) => makeAbgCase(i + 1).answer));
    expect(answers.size).toBe(PRACTICE_LABELS.length);
  });
});
