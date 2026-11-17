"use client";

import { useState, useTransition } from "react";
import { resolveReport, type ModerationResult } from "./actions";

/** Close one error report with a note the reporter can see. */
export function ReportResolver({ reportId }: { reportId: string }) {
  const [note, setNote] = useState("");
  const [result, setResult] = useState<ModerationResult | null>(null);
  const [pending, startTransition] = useTransition();

  if (result?.ok) {
    return (
      <p role="status" className="notice notice-correct">
        {result.message}
      </p>
    );
  }

  const act = (outcome: "resolved" | "dismissed") =>
    startTransition(async () => setResult(await resolveReport(reportId, { outcome, note })));

  return (
    <div className="stack">
      <label className="field">
        <span className="small">What did you do? (seen by the reporter)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} disabled={pending} />
      </label>
      <div className="row">
        <button type="button" className="button" disabled={pending} onClick={() => act("resolved")}>
          Fixed
        </button>
        <button type="button" className="button button-secondary" disabled={pending} onClick={() => act("dismissed")}>
          Dismiss
        </button>
      </div>
      {result && !result.ok && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {result.error}
        </p>
      )}
    </div>
  );
}
