"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { MAX_DELETE_REASON } from "@/lib/moderation/delete";
import { deleteQuestion, undeleteQuestion, type ModerationResult } from "./actions";

/**
 * "Delete question" for admins (24.8), with a confirmation step and an optional
 * reason. After deleting, the same place offers Undo.
 */
export function DeleteQuestionButton({
  questionId,
  label = "Delete question",
  goToModeration = false,
}: {
  questionId: string;
  label?: string;
  /** On the question page: afterwards go to Moderation's list of deleted questions (the page itself is gone). */
  goToModeration?: boolean;
}) {
  const router = useRouter();
  const id = useId();
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<ModerationResult | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [pending, startTransition] = useTransition();
  const reasonRef = useRef<HTMLInputElement>(null);

  if (deleted) {
    return (
      <span className="row small" role="status">
        <span>{result?.ok ? result.message : "Question deleted."}</span>
        <button
          type="button"
          className="button button-secondary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const r = await undeleteQuestion(questionId);
              setResult(r);
              if (r.ok) {
                setDeleted(false);
                setConfirming(false);
              }
            })
          }
        >
          Undo
        </button>
        {result && !result.ok && <span role="alert">{result.error}</span>}
      </span>
    );
  }

  if (!confirming) {
    return (
      <button
        type="button"
        className="button button-danger-secondary"
        onClick={() => {
          setConfirming(true);
          setResult(null);
          // Move focus into the confirmation, once it's shown.
          requestAnimationFrame(() => reasonRef.current?.focus());
        }}
      >
        {label}
      </button>
    );
  }

  return (
    <div className="stack notice" role="group" aria-labelledby={`${id}-title`}>
      <p id={`${id}-title`}>
        <strong>Delete this question?</strong> It disappears from every list, Practise and tag. Its answers, ratings and
        history are kept, and you can undo this on the Moderation page.
      </p>
      <label className="field">
        <span>
          Reason <span className="muted small">(optional, seen by admins)</span>
        </span>
        <input
          ref={reasonRef}
          value={reason}
          maxLength={MAX_DELETE_REASON}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Duplicate of another question"
        />
      </label>
      <p className="row">
        <button
          type="button"
          className="button button-danger"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const r = await deleteQuestion(questionId, reason);
              setResult(r);
              if (r.ok && goToModeration) router.push("/moderation#deleted");
              else if (r.ok) setDeleted(true);
            })
          }
        >
          {pending ? "Deleting…" : "Yes, delete it"}
        </button>
        <button type="button" className="button button-secondary" disabled={pending} onClick={() => setConfirming(false)}>
          Cancel
        </button>
      </p>
      {result && !result.ok && (
        <p role="alert" className="small">
          {result.error}
        </p>
      )}
    </div>
  );
}

/** Undo for the Moderation page's list of deleted questions. */
export function UndeleteButton({ questionId }: { questionId: string }) {
  const [result, setResult] = useState<ModerationResult | null>(null);
  const [pending, startTransition] = useTransition();
  if (result?.ok) return <span className="small muted">{result.message}</span>;
  return (
    <span className="row">
      <button
        type="button"
        className="button button-secondary"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await undeleteQuestion(questionId)))}
      >
        Undo<span className="visually-hidden"> deletion of {questionId}</span>
      </button>
      {result && !result.ok && (
        <span role="alert" className="small">
          {result.error}
        </span>
      )}
    </span>
  );
}
