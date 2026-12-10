import type { Metadata } from "next";
import { Suspense } from "react";
import { getDifficultyData } from "@/lib/difficulty/data";
import { MIN_PEOPLE_FOR_MEASURED, difficultyDisplay } from "@/lib/difficulty/elo";
import { answeredIds } from "@/lib/progress/answered";
import { getMyAttempts } from "@/lib/progress/data";
import { getAnswerStatsOrNull } from "@/lib/quality/data";
import { getListedQuestions, getQuestionDates } from "@/lib/questions/data";
import { mostAnswered } from "@/lib/questions/most-answered";
import {
  SHOW_FILTERS,
  SORTS,
  filterByAnswered,
  needsDifficulty,
  parseShow,
  parseSort,
  sortLabel,
  sortQuestions,
  type SortKey,
} from "@/lib/questions/sort";
import { estimateOf } from "@/lib/questions/types";
import { MostAnsweredList } from "./MostAnsweredList";

export const metadata: Metadata = { title: "Questions · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const DIFFICULTY_NOTE = ` Difficulty is measured from answers once ${MIN_PEOPLE_FOR_MEASURED} people have answered, otherwise it's the writer's estimate.`;

/** The order the list is in, in words, for the line above it. */
function orderNote(sort: SortKey, haveStats: boolean): string {
  if (sort === "answers-desc") {
    return haveStats
      ? ", most answered first. Each person counts once."
      : ". How many people answered each isn't available right now, so they're in alphabetical order of their id.";
  }
  const missing: Partial<Record<SortKey, string>> = {
    "rating-desc": " Questions nobody has rated yet come last.",
    "rating-asc": " Questions nobody has rated yet come last.",
    newest: " Questions with no date come last.",
    oldest: " Questions with no date come last.",
    edited: " Questions with no date come last.",
    "difficulty-desc": DIFFICULTY_NOTE,
    "difficulty-asc": DIFFICULTY_NOTE,
  };
  return `, sorted by ${sortLabel(sort).toLowerCase()}.${missing[sort] ?? ""}`;
}

/**
 * Every listed question, most answered first (24.10), or in the order chosen with
 * ?sort= (37.4), optionally only ones you have or haven't answered with ?show= (39.2). Hidden, out-of-rotation and deleted questions are left out
 * (getListedQuestions). The totals read the session, so this renders inside Suspense.
 */
async function Questions({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const sort = parseSort(first(params.sort));
  const show = parseShow(first(params.show));
  const [{ questions, community }, stats, mine, dates, difficulty] = await Promise.all([
    getListedQuestions(),
    getAnswerStatsOrNull(),
    getMyAttempts(),
    getQuestionDates(),
    needsDifficulty(sort) ? getDifficultyData() : null,
  ]);
  // Your own answers (25.3), so the list can mark them; none when logged out.
  const base = mostAnswered(questions, stats, mine.ok ? answeredIds(mine.attempts) : new Set());
  const levels = difficulty
    ? new Map(questions.map((q) => [q.id, difficultyDisplay(estimateOf(q), difficulty.measured.get(q.id)).level]))
    : null;
  const sorted = sortQuestions(base, sort, { ratings: community.ratings, difficulty: levels, dates });
  // Only ones you have or haven't answered (39.2).
  const rows = filterByAnswered(sorted, show);

  return (
    <>
      <form className="row" method="get">
        <label htmlFor="sort">
          Sort by
        </label>
        <select id="sort" name="sort" defaultValue={sort}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <label htmlFor="show">Show</label>
        <select id="show" name="show" defaultValue={show}>
          {SHOW_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <button type="submit" className="button button-secondary">
          Apply
        </button>
      </form>
      <p className="muted">
        {show === "all" ? rows.length : `${rows.length} of ${sorted.length}`}{" "}
        {(show === "all" ? rows.length : sorted.length) === 1 ? "question" : "questions"}
        {show === "answered" && " (ones you've answered)"}
        {show === "unanswered" && " (ones you haven't answered yet)"}
        {orderNote(sort, stats !== null)}
      </p>
      {rows.length === 0 ? (
        <p>{show === "answered" ? "You haven't answered any of these yet." : "You've answered every question here."}</p>
      ) : (
        <MostAnsweredList key={`${sort}-${show}`} rows={rows} sort={sort} />
      )}
    </>
  );
}

export default function QuestionsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="container stack">
      <h1>Questions</h1>
      <Suspense fallback={<p className="muted">Loading the questions…</p>}>
        <Questions searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
