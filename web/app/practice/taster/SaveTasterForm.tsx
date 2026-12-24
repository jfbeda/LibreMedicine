"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { START_PATH } from "@/lib/auth/routes";
import { saveTasterAnswers, type SaveTasterResult } from "./actions";

/** Practise, starting on "Ones I haven't answered" (48.1). */
export const UNANSWERED_PRACTICE_HREF = "/practice?filter=unanswered";

/** "Save my answers" for the taster's answers (48.1), then where to go next. */
export function SaveTasterForm({ q, a, count }: { q: string; a: string; count: number }) {
  const [result, setResult] = useState<SaveTasterResult | null>(null);
  const [pending, startTransition] = useTransition();
  const done = result?.ok === true;

  return (
    <div className="stack">
      <div role="status">
        {done && (
          <p className="notice">
            {result.saved > 0
              ? `Saved ${result.saved === 1 ? "1 answer" : `${result.saved} answers`} to your progress.`
              : "Nothing new to save."}
            {result.skipped > 0 &&
              ` ${result.skipped === 1 ? "1 question you'd" : `${result.skipped} questions you'd`} already answered ${result.skipped === 1 ? "was" : "were"} left as ${result.skipped === 1 ? "it was" : "they were"}.`}
          </p>
        )}
      </div>
      {result?.ok === false && (
        <p role="alert" className="field-error">
          {result.error}
        </p>
      )}
      {done ? (
        <p className="row">
          <Link href={UNANSWERED_PRACTICE_HREF} className="button button-large">
            Practise questions I haven&apos;t answered
          </Link>
          <Link href="/progress">See my progress</Link>
        </p>
      ) : (
        <p className="row">
          <button
            type="button"
            className="button button-large"
            disabled={pending}
            onClick={() => startTransition(async () => setResult(await saveTasterAnswers(q, a)))}
          >
            {pending ? "Saving…" : count === 1 ? "Save my answer" : `Save my ${count} answers`}
          </button>
          <Link href={START_PATH}>Skip</Link>
        </p>
      )}
    </div>
  );
}
