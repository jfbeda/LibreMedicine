"use client";

import { useState, useTransition } from "react";
import { REPORT_REASONS } from "@/lib/reports/report";
import { reportError } from "./actions";

/** "Report an error" button that opens a short form. Reports flag the question for moderators and other users. */
export function ReportError({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [source, setSource] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  if (done) {
    return (
      <p role="status" className="muted">
        Thanks for reporting this. It flags the question so it can be fixed.
      </p>
    );
  }

  if (!open) {
    return (
      <p>
        <button type="button" className="button button-secondary" onClick={() => setOpen(true)}>
          Report an error
        </button>
      </p>
    );
  }

  return (
    <form
      className="card stack practice-form"
      onSubmit={(e) => {
        e.preventDefault();
        setProblems([]);
        startTransition(async () => {
          const result = await reportError(questionId, { reason, details, source });
          if (result.ok) setDone(true);
          else setProblems(result.problems);
        });
      }}
    >
      <h2 className="report-heading">Report an error</h2>
      <fieldset disabled={pending}>
        <legend>What&apos;s wrong?</legend>
        <div className="stack">
          {REPORT_REASONS.map((r) => (
            <label key={r.value} className="row">
              <input
                type="radio"
                name="reason"
                value={r.value}
                checked={reason === r.value}
                onChange={() => setReason(r.value)}
              />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Details</span>
        <textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)} disabled={pending} />
      </label>
      <label className="field">
        <span>
          Source <span className="muted small">(optional: a guideline or link that shows the problem)</span>
        </span>
        <input value={source} onChange={(e) => setSource(e.target.value)} disabled={pending} />
      </label>
      {problems.length > 0 && (
        <div role="alert" className="notice notice-error">
          <strong>Please fix: </strong>
          {problems.join(" ")}
        </div>
      )}
      <div className="row">
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Sending…" : "Send report"}
        </button>
        <button type="button" className="button button-secondary" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
