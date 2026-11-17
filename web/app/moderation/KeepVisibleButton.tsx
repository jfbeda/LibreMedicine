"use client";

import { useState, useTransition } from "react";
import { setKeepVisible, type ModerationResult } from "./actions";

export function KeepVisibleButton({ questionId, keep }: { questionId: string; keep: boolean }) {
  const [result, setResult] = useState<ModerationResult | null>(null);
  const [pending, startTransition] = useTransition();
  if (result?.ok) return <span className="small muted">{result.message}</span>;
  return (
    <span className="row">
      <button
        type="button"
        className="button button-secondary"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await setKeepVisible(questionId, keep)))}
      >
        {keep ? "Keep visible" : "Allow hiding again"}
      </button>
      {result && !result.ok && (
        <span role="alert" className="small">
          {result.error}
        </span>
      )}
    </span>
  );
}
