"use client";

import { useState, useTransition } from "react";
import { MILESTONE_EVERY, WRITE_PROMPT_EVERY } from "@/lib/donate/milestone";
import { saveWritePrompts } from "./actions";

/** The setting for the "write a question" note (39.3). Saved with the account, so it applies on every device. */
export function WritePromptSetting({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [status, setStatus] = useState<{ error?: string; message?: string }>({});
  const [pending, startTransition] = useTransition();

  return (
    <section aria-labelledby="notes-title" className="stack">
      <h2 id="notes-title">Notes while practising</h2>
      <label className="row">
        <input
          type="checkbox"
          checked={on}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.checked;
            setOn(next);
            setStatus({});
            startTransition(async () => {
              const result = await saveWritePrompts(next);
              if (result.error) setOn(!next);
              setStatus(result);
            });
          }}
        />
        <span>
          Every {WRITE_PROMPT_EVERY} questions, suggest writing a question of my own
        </span>
      </label>
      <p className="muted small">
        The thank-you note every {MILESTONE_EVERY} questions, which asks for a donation, always shows: it helps keep the
        site free.
      </p>
      {status.error && (
        <p role="alert" className="notice notice-error">
          {status.error}
        </p>
      )}
      {status.message && (
        <p role="status" className="muted small">
          {status.message}
        </p>
      )}
    </section>
  );
}
