"use client";

import { useState, useTransition } from "react";
import { clearEditFlags, type ModerationResult } from "./actions";

/** "Clear flags" on a flagged edit (39.9), once it's been dealt with or found fine. */
export function ClearFlagsButton({ questionId, version }: { questionId: string; version: number }) {
  const [result, setResult] = useState<ModerationResult | null>(null);
  const [pending, startTransition] = useTransition();
  if (result?.ok) return <span className="small" role="status">{result.message}</span>;
  return (
    <span className="row small">
      <button
        type="button"
        className="button button-secondary"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await clearEditFlags(questionId, version)))}
      >
        {pending ? "Clearing…" : "Clear flags"}
      </button>
      {result && !result.ok && <span role="alert">{result.error}</span>}
    </span>
  );
}
