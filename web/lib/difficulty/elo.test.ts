import { describe, expect, it } from "vitest";
import {
  difficultyDisplay,
  expectedCorrect,
  levelToRating,
  MIN_PEOPLE_FOR_MEASURED,
  priorLevel,
  questionK,
  ratingToLevel,
  replayElo,
  shouldAskDifficulty,
  type FirstAttempt,
} from "./elo";

const t = (i: number) => new Date(Date.UTC(2026, 10, 17, 0, 0, i)).toISOString();

describe("level and rating conversion", () => {
  it("round-trips levels", () => {
    for (const level of [1, 2, 3, 4, 5]) expect(ratingToLevel(levelToRating(level))).toBe(level);
  });

  it("clamps to 1-5", () => {
    expect(ratingToLevel(-5000)).toBe(1);
    expect(ratingToLevel(9000)).toBe(5);
  });
});

describe("expectedCorrect", () => {
  it("is 50% for equal ratings and higher when the user is stronger", () => {
    expect(expectedCorrect(1500, 1500)).toBeCloseTo(0.5);
    expect(expectedCorrect(1700, 1500)).toBeGreaterThan(0.5);
  });
});

describe("questionK", () => {
  it("starts high and settles to a floor", () => {
    expect(questionK(0)).toBe(40);
    expect(questionK(20)).toBe(20);
    expect(questionK(10_000)).toBe(8);
  });
});

describe("priorLevel", () => {
  it("is the author's estimate without votes", () => {
    expect(priorLevel(4)).toBe(4);
    expect(priorLevel(4, { count: 0, mean: 0 })).toBe(4);
  });

  it("blends votes in, weighting the author as 3 votes", () => {
    expect(priorLevel(4, { count: 3, mean: 2 })).toBe(3);
  });
});

describe("replayElo", () => {
  it("makes a question everyone gets right easier, and one everyone gets wrong harder", () => {
    const priors = new Map([
      ["easy", 3],
      ["hard", 3],
    ]);
    const attempts: FirstAttempt[] = [];
    for (let u = 0; u < 30; u++) {
      attempts.push({ userKey: u, questionId: "easy", correct: true, createdAt: t(u * 2) });
      attempts.push({ userKey: u, questionId: "hard", correct: false, createdAt: t(u * 2 + 1) });
    }
    const result = replayElo(attempts, priors);
    expect(ratingToLevel(result.get("easy")!.rating)).toBeLessThan(3);
    expect(ratingToLevel(result.get("hard")!.rating)).toBeGreaterThan(3);
    expect(result.get("easy")!.people).toBe(30);
  });

  it("counts a miss by strong users as more evidence of difficulty than a miss by weak users", () => {
    const priors = new Map([
      ["warmup", 1],
      ["target", 3],
    ]);
    const strong: FirstAttempt[] = [];
    const weak: FirstAttempt[] = [];
    for (let u = 0; u < 10; u++) {
      // Strong users ace many warm-ups first; weak users miss them.
      for (let k = 0; k < 5; k++) {
        strong.push({ userKey: u, questionId: `warm-${k}`, correct: true, createdAt: t(u * 10 + k) });
        weak.push({ userKey: u, questionId: `warm-${k}`, correct: false, createdAt: t(u * 10 + k) });
      }
      strong.push({ userKey: u, questionId: "target", correct: false, createdAt: t(u * 10 + 9) });
      weak.push({ userKey: u, questionId: "target", correct: false, createdAt: t(u * 10 + 9) });
    }
    const afterStrong = replayElo(strong, priors).get("target")!.rating;
    const afterWeak = replayElo(weak, priors).get("target")!.rating;
    expect(afterStrong).toBeGreaterThan(afterWeak);
  });

  it("starts each question from its prior level", () => {
    const result = replayElo([], new Map([["q", 5]]));
    expect(result.get("q")).toEqual({ rating: levelToRating(5), people: 0 });
  });

  it("does not depend on input order", () => {
    const attempts: FirstAttempt[] = [
      { userKey: 1, questionId: "q", correct: true, createdAt: t(1) },
      { userKey: 2, questionId: "q", correct: false, createdAt: t(2) },
    ];
    const priors = new Map([["q", 3]]);
    expect(replayElo([...attempts].reverse(), priors)).toEqual(replayElo(attempts, priors));
  });
});

describe("difficultyDisplay", () => {
  it("shows the estimate until enough people have answered", () => {
    const d = difficultyDisplay(4, { rating: levelToRating(2), people: MIN_PEOPLE_FOR_MEASURED - 1 });
    expect(d).toMatchObject({ kind: "estimate", level: 4 });
  });

  it("shows the measured level once enough people have answered", () => {
    const d = difficultyDisplay(4, { rating: levelToRating(2), people: MIN_PEOPLE_FOR_MEASURED });
    expect(d).toMatchObject({ kind: "measured", level: 2, people: MIN_PEOPLE_FOR_MEASURED });
  });

  it("blends votes into the estimate", () => {
    expect(difficultyDisplay(4, undefined, { count: 3, mean: 2 })).toMatchObject({
      kind: "estimate",
      level: 3,
      votes: 3,
    });
  });
});

describe("shouldAskDifficulty", () => {
  const base = { people: 0, alreadyVoted: false, askingRating: false, roll: 0 };
  it("asks while data is thin", () => expect(shouldAskDifficulty(base)).toBe(true));
  it("stops once measured", () =>
    expect(shouldAskDifficulty({ ...base, people: MIN_PEOPLE_FOR_MEASURED })).toBe(false));
  it("never asks twice", () => expect(shouldAskDifficulty({ ...base, alreadyVoted: true })).toBe(false));
  it("never alongside a rating prompt", () => expect(shouldAskDifficulty({ ...base, askingRating: true })).toBe(false));
  it("asks only sometimes", () => expect(shouldAskDifficulty({ ...base, roll: 0.9 })).toBe(false));
});
