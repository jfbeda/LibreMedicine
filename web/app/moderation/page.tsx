import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getMyRole } from "@/lib/auth/user";
import { WITHDRAW_AT_REPORTERS } from "@/lib/moderation/flags";
import { getOpenReports } from "@/lib/moderation/reports";
import { getCommunityQuality } from "@/lib/quality/community";
import { getAllQuestions } from "@/lib/questions/data";
import { REPORT_REASONS } from "@/lib/reports/report";
import { KeepVisibleButton } from "./KeepVisibleButton";
import { ReportResolver } from "./ReportResolver";

export const metadata: Metadata = { title: "Moderation · LibreMedicine" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });

function preview(stem: string, max = 90): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

async function Moderation() {
  if ((await getMyRole()) !== "admin") return <p className="notice">This page is for admins.</p>;

  const [reports, questions, community] = await Promise.all([
    getOpenReports(),
    getAllQuestions(),
    getCommunityQuality(),
  ]);
  const { ratings, withdrawn } = community;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const withdrawnQuestions = questions.filter((q) => withdrawn.has(q.id));
  const hiddenByRatings = questions.filter((q) => community.visibility(q.id) === "hidden");
  const shownLess = questions.filter((q) => community.visibility(q.id) === "less");
  const keptVisible = questions.filter((q) => community.keepVisible.has(q.id));
  const reasonLabel = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;

  return (
    <div className="stack">
      <p className="muted small reading">
        Questions go straight into the bank and anyone can improve them. This page is for what needs a person: error
        reports, questions taken out of rotation, and questions sinking through low ratings.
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

      {hiddenByRatings.length > 0 && (
        <section aria-labelledby="hidden">
          <h2 id="hidden">Hidden by low ratings ({hiddenByRatings.length})</h2>
          <ul className="history">
            {hiddenByRatings.map((q) => {
              const r = ratings.get(q.id)!;
              return (
                <li key={q.id} className="row spread">
                  <Link href={`/questions/${q.id}`}>{preview(q.stem, 60)}</Link>
                  <span className="row small">
                    <span className="muted">
                      {r.meanStars.toFixed(1)}★ from {r.count}
                    </span>
                    <KeepVisibleButton questionId={q.id} keep />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {shownLess.length > 0 && (
        <section aria-labelledby="less">
          <h2 id="less">Shown less often: worth rewriting ({shownLess.length})</h2>
          <ul className="history">
            {shownLess.map((q) => {
              const r = ratings.get(q.id)!;
              return (
                <li key={q.id} className="row spread">
                  <Link href={`/questions/${q.id}/edit`}>{preview(q.stem, 70)}</Link>
                  <span className="muted small">
                    {r.meanStars.toFixed(1)}★ from {r.count}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {keptVisible.length > 0 && (
        <section aria-labelledby="kept">
          <h2 id="kept">Kept visible by an admin ({keptVisible.length})</h2>
          <ul className="history">
            {keptVisible.map((q) => (
              <li key={q.id} className="row spread">
                <Link href={`/questions/${q.id}`}>{preview(q.stem, 70)}</Link>
                <KeepVisibleButton questionId={q.id} keep={false} />
              </li>
            ))}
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
