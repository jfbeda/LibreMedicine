import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getMyRole } from "@/lib/auth/user";
import { shouldFlagForRetirement, WITHDRAW_AT_REPORTERS } from "@/lib/moderation/flags";
import { getOpenReports } from "@/lib/moderation/reports";
import { getWithdrawnIds } from "@/lib/moderation/status";
import { getRatingStats } from "@/lib/quality/data";
import { getAllQuestions } from "@/lib/questions/data";
import { REPORT_REASONS } from "@/lib/reports/report";
import { ReportResolver } from "./ReportResolver";

export const metadata: Metadata = { title: "Moderation · LibreMedicine" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });

function preview(stem: string, max = 90): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

async function Moderation() {
  if ((await getMyRole()) !== "admin") return <p className="notice">This page is for admins.</p>;

  const [reports, questions, withdrawn, ratings] = await Promise.all([
    getOpenReports(),
    getAllQuestions(),
    getWithdrawnIds(),
    getRatingStats(),
  ]);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const withdrawnQuestions = questions.filter((q) => withdrawn.has(q.id));
  const lowRated = questions.filter((q) => shouldFlagForRetirement(ratings.get(q.id)));
  const reasonLabel = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;

  return (
    <div className="stack">
      <p className="muted small reading">
        Questions go straight into the bank and anyone can improve them. This page is for what needs a person: error
        reports, questions taken out of rotation, and questions that stay low-rated.
      </p>

      {withdrawnQuestions.length > 0 && (
        <section aria-labelledby="withdrawn">
          <h2 id="withdrawn">Out of rotation ({withdrawnQuestions.length})</h2>
          <p className="muted small">
            {WITHDRAW_AT_REPORTERS} or more people have open error reports on these. Fix the question, then close the
            reports below to bring it back.
          </p>
          <ul className="history">
            {withdrawnQuestions.map((q) => (
              <li key={q.id} className="row spread">
                <Link href={`/questions/${q.id}`}>{preview(q.stem, 70)}</Link>
                <span className="muted small">{q.id}</span>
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
                    {q ? <Link href={`/questions/${q.id}`}>{preview(q.stem, 80)}</Link> : r.question_id}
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

      {lowRated.length > 0 && (
        <section aria-labelledby="low-rated">
          <h2 id="low-rated">Low-rated: worth rewriting ({lowRated.length})</h2>
          <ul className="history">
            {lowRated.map((q) => {
              const r = ratings.get(q.id)!;
              return (
                <li key={q.id} className="row spread">
                  <Link href={`/questions/${q.id}`}>{preview(q.stem, 70)}</Link>
                  <span className="muted small">
                    {r.meanStars.toFixed(1)}★ from {r.count} ratings
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function ModerationPage() {
  return (
    <main className="container">
      <h1>Moderation</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Moderation />
      </Suspense>
    </main>
  );
}
