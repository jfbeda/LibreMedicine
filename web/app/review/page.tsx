import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAllQuestions } from "@/lib/questions/data";
import { topicsOf } from "@/lib/questions/topics";
import { REPORT_REASONS } from "@/lib/reports/report";
import { getRatingStats } from "@/lib/quality/data";
import { getOpenReports, getPendingSubmissions, getUnpublishedSubmissions } from "@/lib/review/data";
import { todayInLondon } from "@/lib/review/decision";
import {
  isReviewDue,
  REVIEW_MAX_AGE_DAYS,
  shouldFlagForRetirement,
  WITHDRAW_AT_REPORTERS,
} from "@/lib/review/rereview";
import { getWithdrawnIds } from "@/lib/review/status";
import { PublishButton, ReportResolver } from "./ReviewControls";
import { ReviewerOnly } from "./ReviewerOnly";

export const metadata: Metadata = { title: "Review queue · LibreMedicine" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });

function preview(stem: string, max = 110): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

async function Queue() {
  const [pending, unpublished, reports, questions, withdrawn, ratings] = await Promise.all([
    getPendingSubmissions(),
    getUnpublishedSubmissions(),
    getOpenReports(),
    getAllQuestions(),
    getWithdrawnIds(),
    getRatingStats(),
  ]);
  const today = todayInLondon();
  const reviewDue = questions.filter((q) => q.status === "reviewed" && isReviewDue(q.last_reviewed, today));
  const withdrawnQuestions = questions.filter((q) => withdrawn.has(q.id));
  const lowRated = questions.filter((q) => shouldFlagForRetirement(ratings.get(q.id)));
  const byId = new Map(questions.map((q) => [q.id, q]));
  const awaitingClinical = questions.filter((q) => q.status !== "reviewed");
  const reasonLabel = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;

  return (
    <div className="stack">
      {withdrawnQuestions.length > 0 && (
        <section aria-labelledby="withdrawn">
          <h2 id="withdrawn">Out of rotation ({withdrawnQuestions.length})</h2>
          <p className="muted small">
            {WITHDRAW_AT_REPORTERS} or more people have open error reports on these. Resolve or dismiss the reports
            below to bring a question back.
          </p>
          <ul className="history">
            {withdrawnQuestions.map((q) => (
              <li key={q.id} className="row spread">
                <Link href={`/review/question/${q.id}`}>{preview(q.stem, 70)}</Link>
                <span className="muted small">{q.id}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {reviewDue.length > 0 && (
        <section aria-labelledby="due">
          <h2 id="due">Review due ({reviewDue.length})</h2>
          <p className="muted small">
            Last reviewed more than {REVIEW_MAX_AGE_DAYS} days ago; guidelines may have changed.
          </p>
          <ul className="history">
            {reviewDue.map((q) => (
              <li key={q.id} className="row spread">
                <Link href={`/review/question/${q.id}`}>{preview(q.stem, 70)}</Link>
                <span className="muted small">last reviewed {q.last_reviewed}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lowRated.length > 0 && (
        <section aria-labelledby="low-rated">
          <h2 id="low-rated">Low-rated: consider rewriting or removing ({lowRated.length})</h2>
          <ul className="history">
            {lowRated.map((q) => {
              const r = ratings.get(q.id)!;
              return (
                <li key={q.id} className="row spread">
                  <Link href={`/review/question/${q.id}`}>{preview(q.stem, 70)}</Link>
                  <span className="muted small">
                    {r.meanStars.toFixed(1)}★ from {r.count} ratings
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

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
