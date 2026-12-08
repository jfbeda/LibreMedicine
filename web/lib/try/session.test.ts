import { describe, expect, it } from "vitest";
import { isTryFinished, nextTryHref, parseTryState, pickTryQuestions, TRY_COUNT, tryHref } from "./session";

const ids = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `topic-${String(i).padStart(2, "0")}` }));

describe("pickTryQuestions", () => {
  it("takes the ten best rated, best first", () => {
    const qs = ids(15);
    const ratings = new Map([
      ["topic-14", { count: 50, meanStars: 4.9 }],
      ["topic-13", { count: 50, meanStars: 4.5 }],
      ["topic-00", { count: 50, meanStars: 1.2 }], // well rated questions beat new ones; poorly rated sink
    ]);
    const picked = pickTryQuestions(qs, ratings);
    expect(picked).toHaveLength(TRY_COUNT);
    expect(picked.slice(0, 2)).toEqual(["topic-14", "topic-13"]);
    expect(picked).not.toContain("topic-00");
  });

  it("with no ratings, gives a fixed order that isn't alphabetical", () => {
    const qs = [...ids(20), { id: "asthma-01" }, { id: "asthma-02" }];
    const a = pickTryQuestions(qs, new Map());
    expect(pickTryQuestions([...qs].reverse(), new Map())).toEqual(a);
    expect(a).not.toEqual([...a].sort());
    expect(new Set(a).size).toBe(TRY_COUNT);
  });

  it("returns all of them when there are fewer than ten", () => {
    expect(pickTryQuestions(ids(3), new Map())).toHaveLength(3);
    expect(pickTryQuestions([], new Map())).toEqual([]);
  });
});

describe("parseTryState", () => {
  const known = new Set(["a-1", "b-2", "c-3"]);

  it("reads the place and score", () => {
    expect(parseTryState({ q: "a-1.b-2.c-3", n: "1", c: "1" }, known)).toEqual({
      ids: ["a-1", "b-2", "c-3"],
      index: 1,
      correct: 1,
    });
  });

  it("starts afresh without a usable session", () => {
    expect(parseTryState({}, known)).toBeNull();
    expect(parseTryState({ q: "zzz-9" }, known)).toBeNull();
  });

  it("drops unknown ids and keeps numbers in range", () => {
    expect(parseTryState({ q: "a-1.gone-1.c-3", n: "9", c: "7" }, known)).toEqual({
      ids: ["a-1", "c-3"],
      index: 2,
      correct: 2,
    });
    expect(parseTryState({ q: "a-1.b-2", n: "-3", c: "x" }, known)).toEqual({ ids: ["a-1", "b-2"], index: 0, correct: 0 });
    expect(parseTryState({ q: "a-1.b-2", n: "1.5", c: "1" }, known)?.index).toBe(0);
  });
});

describe("links", () => {
  it("moves on and counts a right answer", () => {
    const state = { ids: ["a-1", "b-2"], index: 0, correct: 0 };
    expect(nextTryHref(state, true)).toBe("/try?q=a-1.b-2&n=1&c=1");
    expect(nextTryHref(state, false)).toBe("/try?q=a-1.b-2&n=1&c=0");
    expect(tryHref(["a-1"], 0, 0)).toBe("/try?q=a-1&n=0&c=0");
  });

  it("knows when it's finished", () => {
    expect(isTryFinished({ ids: ["a-1", "b-2"], index: 1, correct: 0 })).toBe(false);
    expect(isTryFinished({ ids: ["a-1", "b-2"], index: 2, correct: 1 })).toBe(true);
  });
});
