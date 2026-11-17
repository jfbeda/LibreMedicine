"use client";

import { useState, useTransition } from "react";
import { revertQuestion } from "./actions";

export function RevertButton({ questionId, version }: { questionId: string; version: number }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <span className="row">
      <button
        type="button"
        className="button button-secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await revertQuestion(questionId, version);
            setMessage(result.ok ? `Restored as version ${result.version}. Reload to see it.` : result.error);
          })
        }
      >
        {pending ? "Restoring…" : "Restore this version"}
      </button>
      {message && (
        <span role="status" className="small muted">
          {message}
        </span>
      )}
    </span>
  );
}
