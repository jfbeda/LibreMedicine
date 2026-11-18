"use client";

import { useActionState } from "react";
import { PRACTICE_SIZES } from "@/lib/practice/select";
import { startPractice, type PracticeFormState } from "./actions";

const LEVELS = ["1 · Very easy", "2 · Easy", "3 · Medium", "4 · Hard", "5 · Very hard"];
const FILTERS = [
  { value: "any", label: "Any question" },
  { value: "high-ranking", label: "High-ranking only", hint: "best rated by other users" },
  { value: "unanswered", label: "Ones I haven't answered" },
  { value: "wrong", label: "Ones I got wrong last time" },
];

export function PracticeForm({ topics }: { topics: { tag: string; label: string; total: number }[] }) {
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
        <p className="muted small">Leave all unticked for questions from every topic.</p>
        <div className="checkbox-grid">
          {topics.map((t) => (
            <label key={t.tag} className="row">
              <input type="checkbox" name="topics" value={t.tag} />
              <span>
                {t.label} <span className="muted small">({t.total})</span>
              </span>
            </label>
          ))}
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
