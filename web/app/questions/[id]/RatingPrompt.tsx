"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { rateQuestion } from "./actions";

const STAR_LABELS = ["Poor", "Weak", "OK", "Good", "Excellent"];

/** Optional "How good was this question?" panel shown after some answers. */
export function RatingPrompt({ questionId }: { questionId: string }) {
  const [stars, setStars] = useState<number | null>(null);
  const [unclear, setUnclear] = useState(false);
  const [unhelpful, setUnhelpful] = useState(false);
  const [state, setState] = useState<"open" | "done" | "dismissed">("open");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (state === "dismissed") return null;
  if (state === "done") {
    return (
      <p role="status" className="muted">
        Thanks for rating this question.
      </p>
    );
  }

  return (
    <form
      className="card stack rating"
      onSubmit={(e) => {
        e.preventDefault();
        if (!stars) return;
        setError(null);
        startTransition(async () => {
          const result = await rateQuestion(questionId, { stars, unclear, unhelpfulExplanation: unhelpful });
          if (result.ok) setState("done");
          else setError(result.error);
        });
      }}
    >
      <fieldset className="rating-stars" disabled={pending}>
        <legend>
          <strong>How good was this question?</strong> <span className="muted small">(optional)</span>
        </legend>
        <div className="row">
          {STAR_LABELS.map((label, i) => {
            const value = i + 1;
            return (
              <label key={value} className={`star${stars === value ? " star-selected" : ""}`}>
                <input
                  type="radio"
                  name="stars"
                  value={value}
                  checked={stars === value}
                  onChange={() => setStars(value)}
                  className="visually-hidden"
                />
                <span aria-hidden="true">{"★".repeat(value)}</span>
                <span className="small">
                  {value} · {label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="stack rating-flags" disabled={pending}>
        <legend className="visually-hidden">Any problems?</legend>
        <div className="row spread">
          <label className="row">
            <input type="checkbox" checked={unclear} onChange={(e) => setUnclear(e.target.checked)} />
            The question was unclear
          </label>
          <Link href={`/questions/${questionId}/edit#section-stem`} className="small">
            Edit question
          </Link>
        </div>
        <div className="row spread">
          <label className="row">
            <input type="checkbox" checked={unhelpful} onChange={(e) => setUnhelpful(e.target.checked)} />
            The explanation wasn&apos;t helpful
          </label>
          <Link href={`/questions/${questionId}/edit#section-explanation`} className="small">
            Edit explanation
          </Link>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {error}
        </p>
      )}

      <div className="row">
        <button type="submit" className="button" disabled={!stars || pending}>
          {pending ? "Sending…" : "Send rating"}
        </button>
        <button type="button" className="button button-secondary" onClick={() => setState("dismissed")}>
          No thanks
        </button>
      </div>
    </form>
  );
}
