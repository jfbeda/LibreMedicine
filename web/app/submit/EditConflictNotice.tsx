"use client";

import { useEffect, useRef, useState } from "react";
import { EDIT_CONFLICT_MESSAGE, inputAsText } from "@/lib/questions/conflict";
import type { SubmissionInput } from "@/lib/submissions/build";

/**
 * Shown when a save is refused because someone else saved first (task 22.1). The
 * form keeps everything typed; this offers a look at their change, a copy of the
 * person's own text, and loading the latest version (after a warning).
 */
export function EditConflictNotice({ questionId, input }: { questionId: string; input: SubmissionInput }) {
  const box = useRef<HTMLDivElement>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => box.current?.focus(), []);

  async function copyText() {
    try {
      await navigator.clipboard.writeText(inputAsText(input));
      setCopy("copied");
    } catch {
      setCopy("manual"); // no clipboard access: show the text to copy by hand
    }
  }

  return (
    <div ref={box} tabIndex={-1} role="alert" className="notice notice-error stack">
      <p>
        <strong>Not saved yet.</strong> {EDIT_CONFLICT_MESSAGE}
      </p>
      <p>
        <a href={`/questions/${questionId}/history`} target="_blank" rel="noopener">
          See their change in the history<span className="visually-hidden"> (opens in a new tab)</span>
        </a>
        , then copy your text and load the latest version to make your changes again.
      </p>
      <div className="row">
        <button type="button" className="button button-secondary" onClick={copyText}>
          Copy my text
        </button>
        {!confirming && (
          <button type="button" className="button button-secondary" onClick={() => setConfirming(true)}>
            Load the latest version
          </button>
        )}
      </div>
      <p role="status" className={copy === "copied" ? "small" : "visually-hidden"}>
        {copy === "copied" ? "Copied. Paste it somewhere safe before loading the latest version." : ""}
      </p>
      {copy === "manual" && (
        <label className="field">
          <span>Your text (select it and copy it)</span>
          <textarea readOnly rows={8} value={inputAsText(input)} onFocus={(e) => e.currentTarget.select()} />
        </label>
      )}
      {confirming && (
        <div className="stack">
          <p>
            <strong>This discards your changes.</strong> Copy your text first if you want to keep it.
          </p>
          <div className="row">
            <button type="button" className="button" onClick={() => window.location.reload()}>
              Discard my changes and load the latest
            </button>
            <button type="button" className="button button-secondary" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
