"use client";

import { useState, useTransition } from "react";
import { decideSubmission, markQuestionReviewed, publishSubmission, resolveReport, type ReviewResult } from "./actions";

function ResultMessage({ result }: { result: ReviewResult | null }) {
  if (!result) return null;
  return result.ok ? (
    <p role="status" className="notice notice-correct">
      {result.message}{" "}
      {result.url && (
        <a href={result.url} target="_blank" rel="noreferrer">
          Open the pull request
        </a>
      )}
    </p>
  ) : (
    <p role="alert" className="notice notice-error">
      <strong>Error: </strong>
      {result.error}
    </p>
  );
}

/** Accept / request changes / reject a submission. */
export function DecisionForm({ submissionId }: { submissionId: string }) {
  const [decision, setDecision] = useState("");
  const [comment, setComment] = useState("");
  const [clinicallyChecked, setClinicallyChecked] = useState(false);
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [pending, startTransition] = useTransition();
  const done = result?.ok;

  return (
    <form
      className="card stack practice-form"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () =>
          setResult(await decideSubmission(submissionId, { decision, comment, clinicallyChecked })),
        );
      }}
    >
      <fieldset disabled={pending || done}>
        <legend>Your decision</legend>
        <div className="stack">
          {[
            ["accept", "Accept"],
            ["changes_requested", "Request changes"],
            ["reject", "Reject"],
          ].map(([value, label]) => (
            <label key={value} className="row">
              <input
                type="radio"
                name="decision"
                value={value}
                checked={decision === value}
                onChange={() => setDecision(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>
          Comment for the author <span className="muted small">(required when requesting changes or rejecting)</span>
        </span>
        <textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} disabled={pending || done} />
      </label>
      {decision === "accept" && (
        <label className="row confirm">
          <input
            type="checkbox"
            checked={clinicallyChecked}
            onChange={(e) => setClinicallyChecked(e.target.checked)}
            disabled={pending || done}
          />
          <span>I have also checked it clinically against the review checklist, so mark it as reviewed today.</span>
        </label>
      )}
      <ResultMessage result={result} />
      {!done && (
        <button type="submit" className="button" disabled={!decision || pending}>
          {pending ? "Saving…" : "Save decision"}
        </button>
      )}
    </form>
  );
}

/** Resolve or dismiss one error report with a note. */
export function ReportResolver({ reportId }: { reportId: string }) {
  const [note, setNote] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [pending, startTransition] = useTransition();
  if (result?.ok) return <ResultMessage result={result} />;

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
          Resolved
        </button>
        <button type="button" className="button button-secondary" disabled={pending} onClick={() => act("dismissed")}>
          Dismiss
        </button>
      </div>
      <ResultMessage result={result} />
    </div>
  );
}

/** One-click action buttons (open a PR). */
function ActionButton({ label, run }: { label: string; run: () => Promise<ReviewResult> }) {
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="stack">
      {!result?.ok && (
        <p>
          <button
            type="button"
            className="button"
            disabled={pending}
            onClick={() => startTransition(async () => setResult(await run()))}
          >
            {pending ? "Working…" : label}
          </button>
        </p>
      )}
      <ResultMessage result={result} />
    </div>
  );
}

export function MarkReviewedButton({ questionId }: { questionId: string }) {
  return <ActionButton label="Mark as clinically reviewed" run={() => markQuestionReviewed(questionId)} />;
}

export function PublishButton({ submissionId }: { submissionId: string }) {
  return <ActionButton label="Open pull request" run={() => publishSubmission(submissionId)} />;
}
