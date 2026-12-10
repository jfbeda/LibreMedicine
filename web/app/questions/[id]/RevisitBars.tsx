"use client";

import { useState, useTransition } from "react";
import { MIN_RESPONSES } from "@/lib/questions/distribution";
import { getRevisitDistribution, type RevisitBars as Bars } from "./actions";

/**
 * "Show how others answered" for a question you've answered before (39.6). Opt-in, as
 * the bars can hint at the answer, and you may be revisiting to try it again. The
 * server only gives them to someone who has an answer to this question saved.
 */
export function RevisitBars({ questionId }: { questionId: string }) {
  const [bars, setBars] = useState<Bars | null | undefined>(undefined);
  const [pending, startTransition] = useTransition();

  if (bars === undefined) {
    return (
      <button
        type="button"
        className="link-button small"
        disabled={pending}
        onClick={() => startTransition(async () => setBars(await getRevisitDistribution(questionId).catch(() => null)))}
      >
        {pending ? "Loading…" : "Show how others answered (may hint at the answer)"}
      </button>
    );
  }

  if (bars === null) return <p className="small muted">How others answered isn&apos;t available right now.</p>;
  const { options, distribution } = bars;
  if (distribution.total < MIN_RESPONSES) {
    return <p className="small muted">Not enough answers yet to show how others answered.</p>;
  }

  return (
    <div className="stack" role="status">
      <ul className="options">
        {options.map(([letter, text]) => {
          const share = distribution.percents[letter] ?? 0;
          return (
            <li key={letter} className="option-item">
              <div className="option option-with-share">
                <span className="option-bar" style={{ width: `${share}%` }} aria-hidden="true" />
                <span className="option-letter">{letter}</span>
                <span className="option-text">{text}</span>
                <span className="option-end">
                  <span className="option-share">
                    {share}%<span className="visually-hidden"> of people chose this</span>
                  </span>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="muted small">Bars show how {distribution.total} people answered (each person&apos;s first answer).</p>
    </div>
  );
}
