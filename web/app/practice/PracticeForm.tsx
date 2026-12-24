"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useState } from "react";
import {
  countMatching,
  liveTagCounts,
  MAX_SESSION,
  PRACTICE_SIZES,
  practiceUrl,
  type TagMatch,
  type TagSets,
} from "@/lib/practice/select";
import { filterTags } from "@/lib/questions/tags";
import { ANY_EXAM, DEFAULT_PRACTICE_EXAM } from "@/lib/questions/details";
import type { TopicSummary } from "@/lib/questions/topics";
import { startPractice, type PracticeFormState } from "./actions";

const LEVELS = ["1 · Very easy", "2 · Easy", "3 · Medium", "4 · Hard", "5 · Very hard"];
const FILTERS = [
  { value: "any", label: "Any question" },
  { value: "high-ranking", label: "High-ranking only", hint: "best rated by other users" },
  { value: "unanswered", label: "Ones I haven't answered" },
  { value: "wrong", label: "Ones I got wrong last time" },
];

function TopicBoxes({
  legend,
  topics,
  ticked,
  shown,
  counts,
}: {
  legend: string;
  topics: TopicSummary[];
  /** Tags ticked when the form loads. */
  ticked: Set<string>;
  /** When set, only these tags are visible (the More tags filter); hidden boxes keep their ticks. */
  shown?: Set<string>;
  /** Live counts in "All of these tags" mode (24.12); otherwise each tag's own total. */
  counts?: Map<string, number> | null;
}) {
  if (topics.length === 0) return null;
  return (
    <fieldset className="topic-group">
      <legend>{legend}</legend>
      <div className="checkbox-grid">
        {topics.map((t) => {
          const n = counts?.get(t.tag) ?? t.total;
          return (
            <label
              key={t.tag}
              className={`row${counts && n === 0 ? " tag-none" : ""}`}
              hidden={shown ? !shown.has(t.tag) : undefined}
            >
              <input type="checkbox" name="topics" value={t.tag} defaultChecked={ticked.has(t.tag)} />
              <span>
                {t.label} <span className="muted small">({n})</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Every tag not shown above (task 23.2), folded away with a filter box, so any tag can be
 * practised without leaving the form. Open from the start if a ticked tag is in here.
 */
function MoreTags({
  topics,
  ticked,
  counts,
}: {
  topics: TopicSummary[];
  ticked: Set<string>;
  counts?: Map<string, number> | null;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  if (topics.length === 0) return null;
  const shown = new Set(filterTags(topics, query).map((t) => t.tag));
  return (
    <details className="more-tags" open={topics.some((t) => ticked.has(t.tag)) || undefined}>
      <summary>More tags ({topics.length})</summary>
      <div className="stack">
        <label className="field" htmlFor={`${id}-filter`}>
          <span>Find a tag</span>
          <input
            id={`${id}-filter`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. asthma"
            autoComplete="off"
          />
        </label>
        <p className="visually-hidden" role="status">
          {query ? `${shown.size} ${shown.size === 1 ? "tag matches" : "tags match"}` : ""}
        </p>
        <TopicBoxes legend="Other tags" topics={topics} ticked={ticked} shown={shown} counts={counts} />
        {shown.size === 0 && <p className="muted small">No tag matches “{query}”.</p>}
      </div>
    </details>
  );
}

export function PracticeForm({
  topTags,
  moreTags = [],
  ticked = [],
  initialMatch = "any",
  initialFilter = "any",
  tagSets,
  exams = [DEFAULT_PRACTICE_EXAM],
  defaultExam = DEFAULT_PRACTICE_EXAM,
}: {
  /** The most used other tags. */
  topTags: TopicSummary[];
  /** Every other tag, under "More tags" (23.2). */
  moreTags?: TopicSummary[];
  /** Tags ticked when the form loads, from the address (20.5, 23.3). */
  ticked?: string[];
  /** Any or all of the ticked tags, from ?match= (23.3). */
  initialMatch?: TagMatch;
  /** Which questions is chosen when the form loads, from ?filter= (48.1: "unanswered" after saving the taster). */
  initialFilter?: string;
  /** Each listed question's tags, to count matches as boxes are ticked (23.3). */
  tagSets?: TagSets;
  /** Exams to choose from (42.3): every exam in the bank but GENERAL. */
  exams?: string[];
  /** The exam chosen when the form loads: the person's saved default, or the UKMLA. */
  defaultExam?: string;
}) {
  const [state, action, pending] = useActionState<PracticeFormState, FormData>(startPractice, {});
  const tickedAtStart = new Set(ticked);
  const [chosen, setChosen] = useState<string[]>(ticked);
  const [match, setMatch] = useState<TagMatch>(initialMatch);
  const [touched, setTouched] = useState(false);
  // "Custom" shows a box for any number of questions (50.1).
  const [size, setSize] = useState("10");
  const matching = tagSets ? countMatching(tagSets, chosen, match) : null;
  // In "All of these tags" mode, each tag's number is what ticking it too would give (24.12).
  const counts = tagSets ? liveTagCounts(tagSets, chosen, match) : null;
  const noneMatchAll = match === "all" && chosen.length > 1 && matching === 0;

  // Keep the choice in the address once the user changes something, so the link can be shared.
  useEffect(() => {
    if (touched) window.history.replaceState(null, "", practiceUrl(chosen, match));
  }, [touched, chosen, match]);
  const startButton = (
    <button type="submit" className="button button-large" disabled={pending}>
      {pending ? "Choosing questions…" : "Start questions"}
    </button>
  );
  // Fewer questions match than asked for (51.1): the warning, and a button to go ahead with
  // those. It submits the whole form, with acceptFewer set to the number shown.
  const shortfall = state.shortfall && (
    <div className="notice notice-warning stack-tight">
      <p>
        <strong>{state.shortfall.message}</strong> You asked for {state.shortfall.requested}.
      </p>
      <p className="row">
        <button
          type="submit"
          name="acceptFewer"
          value={state.shortfall.available}
          className="button"
          disabled={pending}
        >
          Continue with {state.shortfall.available === 1 ? "1 question" : `${state.shortfall.available} questions`}
        </button>
        <span className="muted small">or change your choices below.</span>
      </p>
    </div>
  );

  return (
    <form
      action={action}
      className="stack practice-form"
      onChange={(e) => {
        if (!(e.target instanceof HTMLInputElement) || e.target.name !== "topics") return;
        setChosen(new FormData(e.currentTarget).getAll("topics").map(String));
        setTouched(true);
      }}
    >
      {/* Top: start straight away. Both buttons submit the whole form, so they use the same settings. */}
      <div className="practice-intro">
        <p className="muted">Pick what you want to work on below, or start now for 10 random questions.</p>
        {startButton}
        {state.error && (
          <p className="notice notice-error">
            <strong>Error: </strong>
            {state.error}
          </p>
        )}
        {shortfall}
      </div>

      <fieldset>
        <legend>Topics</legend>
        <p className="muted small">
          Leave all unticked for questions from every topic. If you tick several, choose below whether a question needs
          any of them or all of them.
        </p>
        <div className="stack">
          <TopicBoxes legend="Most used tags" topics={topTags} ticked={tickedAtStart} counts={counts} />
          <MoreTags topics={moreTags} ticked={tickedAtStart} counts={counts} />
          <fieldset className="topic-group">
            <legend>Questions with</legend>
            <div className="row">
              {(
                [
                  ["any", "Any of these tags"],
                  ["all", "All of these tags"],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="row">
                  <input
                    type="radio"
                    name="match"
                    value={value}
                    checked={match === value}
                    onChange={() => {
                      setMatch(value);
                      setTouched(true);
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p role="status" className={noneMatchAll ? "notice notice-error" : "small"}>
            {noneMatchAll ? (
              <>
                <strong>No question has all of these tags.</strong> Choose “Any of these tags”, or untick some.
              </>
            ) : matching !== null && chosen.length > 0 ? (
              `${matching} ${matching === 1 ? "question has" : "questions have"} ${
                chosen.length === 1 ? "this tag" : match === "all" ? "all of these tags" : "any of these tags"
              } (before the choices below).`
            ) : (
              ""
            )}
          </p>
          <p className="small">
            <Link href="/tags">Browse all tags</Link>
          </p>
        </div>
      </fieldset>

      {/* 42.3: one exam's questions, plus general ones (no exam, or GENERAL) unless unticked. */}
      <fieldset>
        <legend>Exam</legend>
        <div className="stack">
          <label className="field">
            <span>Questions for</span>
            <select name="examChoice" defaultValue={exams.includes(defaultExam) || defaultExam === ANY_EXAM ? defaultExam : exams[0]}>
              {exams.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
              <option value={ANY_EXAM}>Any exam</option>
            </select>
          </label>
          <label className="row">
            <input type="checkbox" name="includeGeneral" defaultChecked aria-describedby="include-general-note" />
            <span>Include general questions</span>
          </label>
          <p id="include-general-note" className="muted small">
            General questions aren&apos;t tied to one exam. You can change the exam this page starts on from your{" "}
            <Link href="/account#practice-exam">Account</Link> page.
          </p>
        </div>
      </fieldset>

      <fieldset>
        <legend>Which questions</legend>
        <div className="stack">
          {FILTERS.map((f, i) => (
            <label key={f.value} className="row">
              <input
                type="radio"
                name="filter"
                value={f.value}
                defaultChecked={FILTERS.some((x) => x.value === initialFilter) ? f.value === initialFilter : i === 0}
              />
              <span>
                {f.label} {f.hint && <span className="muted small">({f.hint})</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Difficulty</legend>
        <div className="row">
          <label className="field">
            <span>From</span>
            <select name="minLevel" defaultValue="1">
              {LEVELS.map((l, i) => (
                <option key={l} value={i + 1}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>To</span>
            <select name="maxLevel" defaultValue="5">
              {LEVELS.map((l, i) => (
                <option key={l} value={i + 1}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Session</legend>
        <div className="row">
          <label className="field">
            <span>Number of questions</span>
            <select name="count" value={size} onChange={(e) => setSize(e.target.value)}>
              {PRACTICE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
              <option value="custom">Custom…</option>
            </select>
          </label>
          {size === "custom" && (
            <label className="field">
              <span>
                How many <span className="muted small">(1 to {MAX_SESSION})</span>
              </span>
              <input
                name="customCount"
                className="session-count-input"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                maxLength={3}
              />
            </label>
          )}
          <label className="field">
            <span>Order</span>
            <select name="order" defaultValue="random">
              <option value="random">Random</option>
              <option value="bank">In bank order (best first for high-ranking)</option>
            </select>
          </label>
        </div>
        <label className="row session-toggle">
          <input type="checkbox" name="incognito" aria-describedby="incognito-note" />
          <span>Incognito mode</span>
        </label>
        <p id="incognito-note" className="muted small">
          Nothing from the session is saved: questions still count as not done, and your answers don&apos;t change any
          scores. Comments and ratings still work. Good for letting a friend use your account without changing your
          scores.
        </p>
        <label className="row session-toggle">
          <input type="checkbox" name="exam" aria-describedby="exam-note" />
          <span>Exam mode</span>
        </label>
        <p id="exam-note" className="muted small">
          A timer counts up, and no answers or explanations are shown until you submit the whole set. Then you see your
          score, your time and how others would be expected to do. Your answers are saved as usual (unless incognito is
          ticked too).
        </p>
      </fieldset>

      {state.error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {state.error}
        </p>
      )}
      {/* Announced once, from here; the copy at the top is for people who started from there. */}
      <div role="status">{state.shortfall && <span className="visually-hidden">{state.shortfall.message}</span>}</div>
      {shortfall}

      {startButton}
    </form>
  );
}
