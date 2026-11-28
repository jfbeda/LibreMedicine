"use client";

import Link from "next/link";
import { useActionState } from "react";
import { PRACTICE_SIZES } from "@/lib/practice/select";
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
  allTicked = false,
}: {
  legend: string;
  topics: TopicSummary[];
  ticked?: string;
  /** Tick every box (Your tags, 20.8). */
  allTicked?: boolean;
}) {
  if (topics.length === 0) return null;
  return (
    <fieldset className="topic-group">
      <legend>{legend}</legend>
      <div className="checkbox-grid">
        {topics.map((t) => (
          <label key={t.tag} className="row">
            <input type="checkbox" name="topics" value={t.tag} defaultChecked={allTicked || t.tag === ticked} />
            <span>
              {t.label} <span className="muted small">({t.total})</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PracticeForm({
  yourTags = [],
  specialties,
  topTags,
  preselect,
}: {
  /** Tags the user follows (20.8), shown first and ticked. */
  yourTags?: TopicSummary[];
  specialties: TopicSummary[];
  topTags: TopicSummary[];
  /** A tag to tick, from a tag page's "Practise these questions" (20.5); `extra` if it's in neither group. */
  preselect?: (TopicSummary & { extra: boolean }) | null;
}) {
  const [state, action, pending] = useActionState<PracticeFormState, FormData>(startPractice, {});
  const startButton = (
    <button type="submit" className="button button-large" disabled={pending}>
      {pending ? "Choosing questions…" : "Start questions"}
    </button>
  );

  return (
    <form action={action} className="stack practice-form">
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
      </div>

      <fieldset>
        <legend>Topics</legend>
        <p className="muted small">
          Leave all unticked for questions from every topic. Ticking several gives questions with any of them.
        </p>
        <div className="stack">
          {preselect?.extra && <TopicBoxes legend="From the tag page" topics={[preselect]} ticked={preselect.tag} />}
          <TopicBoxes legend="Your tags" topics={yourTags} allTicked />
          <TopicBoxes legend="Specialties" topics={specialties} ticked={preselect?.tag} />
          <TopicBoxes legend="Top tags" topics={topTags} ticked={preselect?.tag} />
          <p className="small">
            <Link href="/tags">Browse all tags</Link>
          </p>
        </div>
      </fieldset>

      <fieldset>
        <legend>Which questions</legend>
        <div className="stack">
          {FILTERS.map((f, i) => (
            <label key={f.value} className="row">
              <input type="radio" name="filter" value={f.value} defaultChecked={i === 0} />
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
            <select name="count" defaultValue="10">
              {PRACTICE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Order</span>
            <select name="order" defaultValue="random">
              <option value="random">Random</option>
              <option value="bank">In bank order (best first for high-ranking)</option>
            </select>
          </label>
        </div>
      </fieldset>

      {state.error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {state.error}
        </p>
      )}

      {startButton}
    </form>
  );
}
