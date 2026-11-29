"use client";

import { useId, useState, useTransition } from "react";
import { MAX_RESTORE_SUMMARY } from "@/lib/questions/restore";
import { revertQuestion } from "./actions";

/**
 * "Restore this version" (21.5: anyone signed in, once migration 0015 has run).
 * Asks for a short summary first, prefilled, e.g. "Restored the version from 3 Dec 2026".
 */
export function RevertButton({
  questionId,
  version,
  baseVersion,
  defaultSummary,
}: {
  questionId: string;
  version: number;
  /** The current version when the page was loaded (22.1). */
  baseVersion: number;
  defaultSummary: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState(defaultSummary);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (message) {
    return (
      <p role="status" className="small">
        {message}
      </p>
    );
  }

  if (!open) {
    return (
      <p>
        <button type="button" className="button button-secondary" onClick={() => setOpen(true)}>
          Restore this version
        </button>
      </p>
    );
  }

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await revertQuestion(questionId, version, summary, baseVersion);
          setMessage(
            result.ok
              ? `Restored as version ${result.version}, credited to you. Reload to see it.`
              : result.error,
          );
        });
      }}
    >
      <label className="field" htmlFor={`${id}-summary`}>
        <span>
          Why restore it? <span className="muted small">(shown in the history)</span>
        </span>
        <input
          id={`${id}-summary`}
          value={summary}
          maxLength={MAX_RESTORE_SUMMARY}
          onChange={(e) => setSummary(e.target.value)}
          autoFocus
        />
      </label>
      <p className="row">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Restoring…" : "Restore"}
        </button>
        <button type="button" className="button button-secondary" onClick={() => setOpen(false)} disabled={pending}>
          Cancel
        </button>
      </p>
      <p className="muted small">The current version stays in the history, so this can be undone too.</p>
    </form>
  );
}
