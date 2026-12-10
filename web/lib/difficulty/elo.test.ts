import { describe, expect, it } from "vitest";
import {
  difficultyDisplay,
  expectedCorrect,
  guessChance,
  levelToRating,
  MIN_PEOPLE_FOR_MEASURED,
  questionK,
  ratingToLevel,
  replayElo,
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

  it("never falls below the chance of guessing (38.1)", () => {
    expect(expectedCorrect(1500, 1500, 0.2)).toBeCloseTo(0.6);
    expect(expectedCorrect(0, 5000, 0.2)).toBeCloseTo(0.2);
    expect(expectedCorrect(5000, 0, 0.2)).toBeCloseTo(1);
  });

  it("gives one in the number of options as the guess", () => {
    expect(guessChance(5)).toBeCloseTo(0.2);
    expect(guessChance(4)).toBeCloseTo(0.25);
    expect(guessChance(0)).toBe(0);
  });
});

describe("questionK", () => {
  it("starts high and settles to a floor", () => {
    expect(questionK(0)).toBe(40);
    expect(questionK(20)).toBe(20);
    expect(questionK(10_000)).toBe(8);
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

  it("counts a right answer for less when it could have been a guess (38.1)", () => {
    const attempts: FirstAttempt[] = [{ userKey: 1, questionId: "q", correct: true, createdAt: t(1) }];
    const priors = new Map([["q", 3]]);
    const noGuess = replayElo(attempts, priors).get("q")!.rating;
    const withGuess = replayElo(attempts, priors, new Map([["q", 0.2]])).get("q")!.rating;
    // Both fall (it was answered), but less when a guess could explain it.
    expect(withGuess).toBeLessThan(levelToRating(3));
    expect(withGuess).toBeGreaterThan(noGuess);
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

  it("uses the author's estimate before anyone has answered", () => {
    expect(difficultyDisplay(4, undefined)).toEqual({ kind: "estimate", level: 4, people: 0 });
  });
});
