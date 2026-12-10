import { describe, expect, it } from "vitest";
import type { AnsweredRow } from "./most-answered";
import {
  DEFAULT_SORT,
  SHOW_FILTERS,
  SORTS,
  filterByAnswered,
  needsDifficulty,
  parseShow,
  parseSort,
  sortQuestions,
  type SortData,
} from "./sort";

const row = (id: string, people: number | null, answered = false): AnsweredRow => ({
  id,
  preview: id,
  tags: [],
  people,
  answered,
});

// In most-answered order, as the page passes them.
const rows = [row("a", 9), row("b", 5, true), row("c", 2), row("d", 0, true)];

const data: SortData = {
  ratings: new Map([
    ["a", { count: 2, meanStars: 3 }],
    ["b", { count: 4, meanStars: 4.5 }],
    ["c", { count: 1, meanStars: 3 }],
  ]),
  difficulty: new Map([
    ["a", 2],
    ["b", 4.2],
    ["c", 3],
    ["d", 3],
  ]),
  dates: {
    a: { createdAt: "2026-11-01T10:00:00+00:00", updatedAt: "2026-12-08T10:00:00+00:00" },
    b: { createdAt: "2026-12-05T10:00:00+00:00", updatedAt: "2026-12-05T10:00:00+00:00" },
    c: { createdAt: "2026-11-20T10:00:00+00:00", updatedAt: "2026-12-09T09:00:00+00:00" },
  },
};

const ids = (sort: Parameters<typeof sortQuestions>[1], d: SortData = data) =>
  sortQuestions(rows, sort, d).map((r) => r.id);

describe("parseSort", () => {
  it("accepts every listed sort and falls back to the default", () => {
    for (const s of SORTS) expect(parseSort(s.value)).toBe(s.value);
    expect(parseSort(undefined)).toBe(DEFAULT_SORT);
    expect(parseSort("nonsense")).toBe(DEFAULT_SORT);
  });
});

describe("sortQuestions (37.4)", () => {
  it("keeps the most-answered order by default", () => {
    expect(ids("answers-desc")).toEqual(["a", "b", "c", "d"]);
  });

  it("sorts by fewest answers", () => {
    expect(ids("answers-asc")).toEqual(["d", "c", "b", "a"]);
  });

  it("sorts by average rating, more ratings first on a tie, unrated last both ways", () => {
    expect(ids("rating-desc")).toEqual(["b", "a", "c", "d"]);
    expect(ids("rating-asc")).toEqual(["a", "c", "b", "d"]);
  });

  it("sorts by difficulty, ties in most-answered order", () => {
    expect(ids("difficulty-desc")).toEqual(["b", "c", "d", "a"]);
    expect(ids("difficulty-asc")).toEqual(["a", "c", "d", "b"]);
  });

  it("sorts by date added and last edit, questions without dates last", () => {
    expect(ids("newest")).toEqual(["b", "c", "a", "d"]);
    expect(ids("oldest")).toEqual(["a", "c", "b", "d"]);
    expect(ids("edited")).toEqual(["c", "a", "b", "d"]);
  });

  it("copes with missing data", () => {
    const none: SortData = { ratings: new Map(), difficulty: null, dates: null };
    expect(ids("rating-desc", none)).toEqual(["a", "b", "c", "d"]);
    expect(ids("newest", none)).toEqual(["a", "b", "c", "d"]);
    expect(sortQuestions(rows, "difficulty-asc", none).every((r) => r.difficulty === null)).toBe(true);
  });

  it("only needs the difficulty replay for difficulty sorts", () => {
    expect(needsDifficulty("difficulty-asc")).toBe(true);
    expect(needsDifficulty("rating-desc")).toBe(false);
  });
});

describe("filterByAnswered (39.2)", () => {
  it("reads ?show= and falls back to all", () => {
    for (const f of SHOW_FILTERS) expect(parseShow(f.value)).toBe(f.value);
    expect(parseShow(undefined)).toBe("all");
    expect(parseShow("nonsense")).toBe("all");
  });

  it("keeps all, only answered or only unanswered, in order", () => {
    expect(filterByAnswered(rows, "all").map((r) => r.id)).toEqual(["a", "b", "c", "d"]);
    expect(filterByAnswered(rows, "answered").map((r) => r.id)).toEqual(["b", "d"]);
    expect(filterByAnswered(rows, "unanswered").map((r) => r.id)).toEqual(["a", "c"]);
  });

  it("combines with a sort", () => {
    const sorted = sortQuestions(rows, "answers-asc", data);
    expect(filterByAnswered(sorted, "unanswered").map((r) => r.id)).toEqual(["c", "a"]);
  });
});
