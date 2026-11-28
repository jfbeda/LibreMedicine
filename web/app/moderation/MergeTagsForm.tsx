"use client";

import { useId, useState, useTransition } from "react";
import { mergeTags } from "./actions";

/** Admins merge a duplicate tag into the one to keep (task 20.6). Asks to confirm first. */
export function MergeTagsForm({ tags }: { tags: { tag: string; count: number }[] }) {
  const id = useId();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const countOf = (t: string) => tags.find((x) => x.tag === t.trim())?.count ?? 0;

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(null);
        if (!confirming) {
          setConfirming(true);
          return;
        }
        startTransition(async () => {
          const result = await mergeTags(from, to);
          setMessage(result.ok ? { ok: true, text: result.message } : { ok: false, text: result.error });
          setConfirming(false);
          if (result.ok) {
            setFrom("");
            setTo("");
          }
        });
      }}
    >
      <datalist id={`${id}-tags`}>
        {tags.map((t) => (
          <option key={t.tag} value={t.tag} />
        ))}
      </datalist>
      <div className="row">
        <label className="field grow">
          <span>Tag to merge away</span>
          <input
            list={`${id}-tags`}
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setConfirming(false);
            }}
            placeholder="e.g. af"
            autoCapitalize="none"
            required
          />
        </label>
        <label className="field grow">
          <span>Tag to keep</span>
          <input
            list={`${id}-tags`}
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setConfirming(false);
            }}
            placeholder="e.g. atrial-fibrillation"
            autoCapitalize="none"
            required
          />
        </label>
      </div>
      {confirming && (
        <p className="notice" role="status">
          Merge <strong>{from.trim()}</strong> ({countOf(from)} {countOf(from) === 1 ? "question" : "questions"}) into{" "}
          <strong>{to.trim()}</strong>? Each affected question gets a new version, and typing {from.trim()} in the editor
          will add {to.trim()} from now on. Press Merge again to go ahead.
        </p>
      )}
      <p className="row">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Merging…" : confirming ? "Merge" : "Check merge"}
        </button>
        {confirming && (
          <button type="button" className="button button-secondary" onClick={() => setConfirming(false)}>
            Cancel
          </button>
        )}
      </p>
      {message && (
        <p role={message.ok ? "status" : "alert"} className={`notice ${message.ok ? "notice-correct" : "notice-error"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
