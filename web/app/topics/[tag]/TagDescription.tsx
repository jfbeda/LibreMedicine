"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { MAX_TAG_DESCRIPTION } from "@/lib/questions/tags";
import { saveTagDescription } from "./actions";

/**
 * A tag's description at the top of its page, with "Edit description" for anyone
 * signed in (task 20.7). Descriptions are CC BY-SA 4.0, like questions.
 */
export function TagDescription({
  tag,
  initial,
  editable,
}: {
  tag: string;
  initial: string;
  /** False before migration 0017 runs: the description can't be saved yet. */
  editable: boolean;
}) {
  const id = useId();
  const [description, setDescription] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  if (!editing) {
    return (
      <div className="stack tag-description">
        {description ? <p>{description}</p> : editable && <p className="muted small">No description yet.</p>}
        {message && (
          <p role="status" className="small">
            {message.text}
          </p>
        )}
        {editable && (
          <p>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setDraft(description);
                setMessage(null);
                setEditing(true);
              }}
            >
              {description ? "Edit description" : "Add a description"}
            </button>
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      className="stack tag-description"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await saveTagDescription(tag, draft);
          if (result.ok) {
            setDescription(result.description);
            setEditing(false);
            setMessage({ ok: true, text: "Saved. Every version is kept." });
          } else {
            setMessage({ ok: false, text: result.error });
          }
        });
      }}
    >
      <label className="field" htmlFor={`${id}-text`}>
        <span>
          What this tag is for <span className="muted small">(up to {MAX_TAG_DESCRIPTION} characters)</span>
        </span>
        <textarea
          id={`${id}-text`}
          rows={3}
          maxLength={MAX_TAG_DESCRIPTION}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="e.g. Recognising and managing atrial fibrillation, including anticoagulation"
          aria-describedby={`${id}-licence`}
          autoFocus
        />
      </label>
      <p className="muted small" id={`${id}-licence`}>
        Descriptions are released under <Link href="/licences">CC BY-SA 4.0</Link>, like questions. Leave it empty to
        remove the description.
      </p>
      {message && !message.ok && (
        <p role="alert" className="notice notice-error">
          {message.text}
        </p>
      )}
      <p className="row">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Saving…" : "Save description"}
        </button>
        <button type="button" className="button button-secondary" onClick={() => setEditing(false)} disabled={pending}>
          Cancel
        </button>
      </p>
    </form>
  );
}
