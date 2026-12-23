import { describe, expect, it } from "vitest";
import { APGAR_SIGNS, apgarMeaning, apgarTotal, makeApgarCase } from "./apgar";

describe("APGAR score (43.2)", () => {
  it("adds up five signs of 0 to 2", () => {
    expect(APGAR_SIGNS.map((s) => s.name[0]).join("")).toBe("APGAR");
    expect(apgarTotal({ appearance: 1, pulse: 2, grimace: 2, activity: 2, respiration: 2 })).toBe(9);
    expect(apgarTotal({ appearance: 0, pulse: 0, grimace: 0, activity: 0, respiration: 0 })).toBe(0);
  });

  it("puts totals in the usual bands", () => {
    expect(apgarMeaning(10).band).toBe("reassuring");
    expect(apgarMeaning(7).band).toBe("reassuring");
    expect(apgarMeaning(6).band).toBe("moderate");
    expect(apgarMeaning(4).band).toBe("moderate");
    expect(apgarMeaning(3).band).toBe("low");
  });

  it("makes cases whose total matches their signs, with every band coming up", () => {
    const bands = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const c = makeApgarCase(seed);
      expect(c.total).toBe(apgarTotal(c.scores));
      expect(c.text).toMatch(/^\d+ minutes? after birth: .+\.$/);
      expect(c.text).not.toMatch(/the baby (blue|pale|pink)/);
      // The heart rate given fits the pulse score.
      const rate = c.text.match(/about (\d+) a minute/);
      if (c.scores.pulse === 0) expect(rate).toBeNull();
      else expect(Number(rate![1]) >= 100).toBe(c.scores.pulse === 2);
      bands.add(apgarMeaning(c.total).band);
    }
    expect(bands).toEqual(new Set(["low", "moderate", "reassuring"]));
  });

  it("is the same case for the same seed", () => {
    expect(makeApgarCase(7)).toEqual(makeApgarCase(7));
  });
});
