import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAllQuestions } from "@/lib/questions/data";
import { topicsOf } from "@/lib/questions/topics";
import { REPORT_REASONS } from "@/lib/reports/report";
import { getOpenReports, getPendingSubmissions, getUnpublishedSubmissions } from "@/lib/review/data";
import { PublishButton, ReportResolver } from "./ReviewControls";
import { ReviewerOnly } from "./ReviewerOnly";

export const metadata: Metadata = { title: "Review queue · LibreMedicine" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });

function preview(stem: string, max = 110): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

async function Queue() {
  const [pending, unpublished, reports, questions] = await Promise.all([
    getPendingSubmissions(),
    getUnpublishedSubmissions(),
    getOpenReports(),
    getAllQuestions(),
  ]);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const awaitingClinical = questions.filter((q) => q.status !== "reviewed");
  const reasonLabel = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;

  return (
    <div className="stack">
      <section aria-labelledby="submissions">
        <h2 id="submissions">Written questions waiting ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="muted">Nothing waiting.</p>
        ) : (
          <ul className="question-list">
            {pending.map((s) => (
              <li key={s.id}>
                <Link href={`/review/${s.id}`} className="card card-link">
                  <span className="muted small">
                    {topicsOf(s.content)[0]?.label ?? "No topic"} · sent {dateFormat.format(new Date(s.created_at))}
                  </span>
                  <span>{preview(s.content.stem)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {unpublished.length > 0 && (
        <section aria-labelledby="unpublished">
          <h2 id="unpublished">Accepted, pull request not yet opened ({unpublished.length})</h2>
          <ul className="question-list">
            {unpublished.map((s) => (
              <li key={s.id} className="card stack">
                <span>{preview(s.content.stem)}</span>
                <PublishButton submissionId={s.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="reports">
        <h2 id="reports">Error reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="muted">No open reports.</p>
        ) : (
          <ul className="question-list">
            {reports.map((r) => {
              const q = byId.get(r.question_id);
              return (
                <li key={r.id} className="card stack">
                  <div className="row spread small">
                    <strong>{reasonLabel(r.reason)}</strong>
                    <span className="muted">{dateFormat.format(new Date(r.created_at))}</span>
                  </div>
                  <p className="submission-stem">
                    {q ? <Link href={`/review/question/${q.id}`}>{preview(q.stem, 80)}</Link> : r.question_id}
                  </p>
                  <blockquote className="reviewer-comment">{r.details}</blockquote>
                  {r.source && <p className="small">Source given: {r.source}</p>}
                  <ReportResolver reportId={r.id} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="clinical">
        <h2 id="clinical">Bank questions awaiting clinical review ({awaitingClinical.length})</h2>
        <p className="muted small">
          Check each against <code>docs/clinical-review-checklist.md</code> before marking it reviewed.
        </p>
        <ul className="history">
          {awaitingClinical.map((q) => (
            <li key={q.id} className="row spread">
              <Link href={`/review/question/${q.id}`}>{preview(q.stem, 70)}</Link>
              <span className="muted small">{topicsOf(q)[0]?.label}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <main className="container">
      <h1>Review queue</h1>
      <Suspense fallback={<p className="muted">Loading the queue…</p>}>
        <ReviewerOnly>
          <Queue />
        </ReviewerOnly>
      </Suspense>
    </main>
  );
}
