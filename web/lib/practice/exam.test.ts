import { describe, expect, it } from "vitest";
import { USER_START, levelToRating } from "@/lib/difficulty/elo";
import {
  EXAM_MIN_ANSWERS,
  clockText,
  expectedMean,
  expectedScoreCurve,
  formatDuration,
  parseExamChoices,
  parseExamResult,
  percentileOf,
  poissonBinomial,
} from "./exam";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("poissonBinomial", () => {
  it("matches the binomial for equal chances", () => {
    const d = poissonBinomial([0.5, 0.5]);
    expect(d).toEqual([0.25, 0.5, 0.25]);
  });

  it("handles certain and impossible questions", () => {
    expect(poissonBinomial([1, 0, 1])).toEqual([0, 0, 1, 0]);
    expect(poissonBinomial([])).toEqual([1]);
  });
});

describe("expectedScoreCurve", () => {
  const questions = [3, 3, 4, 2].map((level) => ({ rating: levelToRating(level), guess: 0.2 }));

  it("is a distribution over 0 to n", () => {
    const { curve } = expectedScoreCurve([], questions);
    expect(curve).toHaveLength(5);
    expect(sum(curve)).toBeCloseTo(1, 10);
  });

  it("stands in a newcomer when nobody has enough answers", () => {
    const few = [{ rating: 2400, answers: EXAM_MIN_ANSWERS - 1 }];
    const alone = expectedScoreCurve(few, questions);
    expect(alone.people).toBe(0);
    expect(alone.curve).toEqual(expectedScoreCurve([{ rating: USER_START, answers: 99 }], questions).curve);
  });

  it("moves right for stronger people", () => {
    const weak = expectedScoreCurve([{ rating: 1100, answers: 50 }], questions);
    const strong = expectedScoreCurve([{ rating: 1900, answers: 50 }], questions);
    expect(expectedMean(strong.curve)).toBeGreaterThan(expectedMean(weak.curve));
    expect(strong.people).toBe(1);
  });
});

describe("percentileOf", () => {
  it("counts a tie as half", () => {
    const curve = [0.25, 0.5, 0.25];
    expect(percentileOf(curve, 0)).toBe(13);
    expect(percentileOf(curve, 1)).toBe(50);
    expect(percentileOf(curve, 2)).toBe(88);
  });
});

describe("times", () => {
  it("formats durations and the clock", () => {
    expect(formatDuration(45)).toBe("45 s");
    expect(formatDuration(245)).toBe("4 min 05 s");
    expect(formatDuration(3725)).toBe("1 h 02 min");
    expect(clockText(5)).toBe("0:05");
    expect(clockText(725)).toBe("12:05");
    expect(clockText(3725)).toBe("1:02:05");
  });
});

describe("stored data", () => {
  it("keeps only known ids and option letters", () => {
    expect(parseExamChoices({ a: "B", b: "Z", c: "A", evil: "A" }, ["a", "b", "c"])).toEqual({ a: "B", c: "A" });
    expect(parseExamChoices(null, ["a"])).toEqual({});
    expect(parseExamChoices(["A"], ["a"])).toEqual({});
  });

  it("rejects malformed results", () => {
    expect(parseExamResult(null)).toBeNull();
    expect(parseExamResult({ questions: [], curve: ["x"], score: 0, total: 0, people: 0 })).toBeNull();
    const ok = { questions: [], curve: [1], score: 0, total: 0, people: 0, seconds: null, saved: true };
    expect(parseExamResult(ok)).toEqual(ok);
  });
});
