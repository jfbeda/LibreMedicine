"use client";

import { useState, useTransition } from "react";
import { setFeedbackDone } from "./actions";

/** "Done" checkbox for one piece of feedback (26.7). */
export function DoneToggle({ id, done, label }: { id: number; done: boolean; label: string }) {
  const [checked, setChecked] = useState(done);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <span className="done-toggle">
      <label className="row small">
        <input
          type="checkbox"
          checked={checked}
          disabled={pending}
          aria-label={`Done: ${label}`}
          onChange={(e) => {
            const next = e.target.checked;
            setChecked(next);
            setError("");
            startTransition(async () => {
              const result = await setFeedbackDone(id, next);
              if (!result.ok) {
                setChecked(!next);
                setError(result.error);
              }
            });
          }}
        />
        Done
      </label>
      {error && (
        <span role="alert" className="small notice-error">
          {error}
        </span>
      )}
    </span>
  );
}
