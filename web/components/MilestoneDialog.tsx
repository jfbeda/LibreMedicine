"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  DONATE_URL,
  WRITE_PROMPT_MESSAGE,
  milestoneHeading,
  milestoneMessage,
  milestoneTotalLine,
  type MilestoneKind,
} from "@/lib/donate/milestone";

/**
 * The note at a milestone: the thank-you every 100 questions (27.1), or the nudge to write
 * a question every 20 in between (36.2). A native modal <dialog>: the browser traps focus
 * inside it, closes it on Escape and puts focus back where it was when it closes.
 *
 * The effect only opens it, and never closes it in a clean-up (36.1): React runs effects
 * twice in development, and a close() there sent a late "close" event that shut the
 * reopened dialog at once. When the component goes, the dialog leaves the page with it.
 */
export function MilestoneDialog({
  count,
  totalAnswers,
  kind,
  onClose,
}: {
  count: number;
  /** Every answer, repeats included, for the thank-you's first line (39.1). */
  totalAnswers?: number;
  kind: MilestoneKind;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="donate-dialog"
      aria-labelledby="milestone-heading"
      aria-describedby="milestone-message"
      onClose={onClose}
    >
      <div className="stack">
        <h2 id="milestone-heading">
          <span aria-hidden="true">{kind === "donate" ? "🎉 " : "✍️ "}</span>
          {milestoneHeading(count)}
        </h2>
        <div id="milestone-message" className="stack">
          {kind === "donate" && milestoneTotalLine(count, totalAnswers) && <p>{milestoneTotalLine(count, totalAnswers)}</p>}
          <p>{kind === "donate" ? milestoneMessage(count) : WRITE_PROMPT_MESSAGE}</p>
        </div>
        <div className="row">
          {kind === "donate" ? (
            <a className="button" href={DONATE_URL} target="_blank" rel="noopener noreferrer">
              Buy me a coffee<span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          ) : (
            <Link className="button" href="/submit" onClick={() => ref.current?.close()}>
              Write a question
            </Link>
          )}
          <button type="button" className="button button-secondary" onClick={() => ref.current?.close()} autoFocus>
            Maybe later
          </button>
        </div>
      </div>
    </dialog>
  );
}
