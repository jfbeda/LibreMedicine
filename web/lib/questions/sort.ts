import type { RatingStats } from "@/lib/quality/wilson";
import type { AnsweredRow } from "./most-answered";

/**
 * Sorting the Questions page (37.4). The list starts most answered first (24.10);
 * these reorder it. A question without the measure being sorted on (no ratings yet,
 * no date) goes after the rest whichever way the list runs, and ties keep the
 * most-answered order.
 */
export const SORTS = [
  { value: "answers-desc", label: "Most answered" },
  { value: "answers-asc", label: "Fewest answers" },
  { value: "rating-desc", label: "Rating (high to low)" },
  { value: "rating-asc", label: "Rating (low to high)" },
  { value: "difficulty-desc", label: "Difficulty (hardest first)" },
  { value: "difficulty-asc", label: "Difficulty (easiest first)" },
  { value: "newest", label: "Date added (newest first)" },
  { value: "oldest", label: "Date added (oldest first)" },
  { value: "edited", label: "Recently edited" },
] as const;

export type SortKey = (typeof SORTS)[number]["value"];

export const DEFAULT_SORT: SortKey = "answers-desc";

/** The sort named in ?sort=, or the default for anything else. */
export function parseSort(value: string | undefined): SortKey {
  return SORTS.some((s) => s.value === value) ? (value as SortKey) : DEFAULT_SORT;
}

export function sortLabel(sort: SortKey): string {
  return SORTS.find((s) => s.value === sort)!.label;
}

/** Which questions to list by whether you've answered them (39.2). */
export const SHOW_FILTERS = [
  { value: "all", label: "All questions" },
  { value: "answered", label: "Only ones I've answered" },
  { value: "unanswered", label: "Only ones I haven't answered" },
] as const;

export type ShowFilter = (typeof SHOW_FILTERS)[number]["value"];

/** The filter named in ?show=, or "all" for anything else. */
export function parseShow(value: string | undefined): ShowFilter {
  return SHOW_FILTERS.some((f) => f.value === value) ? (value as ShowFilter) : "all";
}

/** The rows the filter keeps, in the same order. */
export function filterByAnswered<T extends { answered: boolean }>(rows: T[], show: ShowFilter): T[] {
  if (show === "all") return rows;
  return rows.filter((r) => r.answered === (show === "answered"));
}

/** Whether a sort needs the difficulty replay (which reads every first answer), so it's only loaded then. */
export function needsDifficulty(sort: SortKey): boolean {
  return sort === "difficulty-desc" || sort === "difficulty-asc";
}

export type SortData = {
  ratings: ReadonlyMap<string, RatingStats>;
  /** Shown difficulty level (1 to 5) per question; null when not loaded. */
  difficulty: ReadonlyMap<string, number> | null;
  /** When each question was added and last changed on the site; questions only in files have none. */
  dates: Readonly<Record<string, { createdAt: string; updatedAt: string }>> | null;
};

export type SortedRow = AnsweredRow & {
  rating: RatingStats | null;
  difficulty: number | null;
  createdAt: string | null;
  updatedAt: string | null;
};

/** -1 for "a first", 1 for "b first"; null values always last. */
function compareMissingLast<T>(a: T | null, b: T | null, compare: (a: T, b: T) => number): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return compare(a, b);
}

const byNumber = (dir: 1 | -1) => (a: number, b: number) => dir * (a - b);
const byText = (dir: 1 | -1) => (a: string, b: string) => dir * a.localeCompare(b);

/** Adds the sort data to the rows (in most-answered order) and sorts them. */
export function sortQuestions(rows: AnsweredRow[], sort: SortKey, data: SortData): SortedRow[] {
  const full: SortedRow[] = rows.map((row) => {
    const rating = data.ratings.get(row.id);
    const dates = data.dates?.[row.id];
    return {
      ...row,
      rating: rating && rating.count > 0 ? rating : null,
      difficulty: data.difficulty?.get(row.id) ?? null,
      createdAt: dates?.createdAt ?? null,
      updatedAt: dates?.updatedAt ?? null,
    };
  });

  const compare: ((a: SortedRow, b: SortedRow) => number) | null = (() => {
    switch (sort) {
      case "answers-desc":
        return null; // already in this order
      case "answers-asc":
        return (a, b) => compareMissingLast(a.people, b.people, byNumber(1));
      case "rating-desc":
      case "rating-asc": {
        const dir = sort === "rating-desc" ? -1 : 1;
        // Average stars; between equal averages, more ratings first.
        return (a, b) =>
          compareMissingLast(a.rating, b.rating, (x, y) => byNumber(dir)(x.meanStars, y.meanStars) || y.count - x.count);
      }
      case "difficulty-desc":
        return (a, b) => compareMissingLast(a.difficulty, b.difficulty, byNumber(-1));
      case "difficulty-asc":
        return (a, b) => compareMissingLast(a.difficulty, b.difficulty, byNumber(1));
      case "newest":
        return (a, b) => compareMissingLast(a.createdAt, b.createdAt, byText(-1));
      case "oldest":
        return (a, b) => compareMissingLast(a.createdAt, b.createdAt, byText(1));
      case "edited":
        return (a, b) => compareMissingLast(a.updatedAt, b.updatedAt, byText(-1));
    }
  })();

  // Array.prototype.sort is stable, so ties keep the most-answered order.
  return compare ? full.sort(compare) : full;
}
