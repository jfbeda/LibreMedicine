import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getRatingStats } from "@/lib/quality/data";
import { qualityScore } from "@/lib/quality/wilson";
import { getAllQuestions } from "@/lib/questions/data";
import { topicsOf } from "@/lib/questions/topics";
import { getAnswerStats, getMySubmissions, type Submission } from "@/lib/submissions/data";

export const metadata: Metadata = { title: "My questions · LibreMedicine" };

const STATUS_LABEL: Record<Submission["status"] | "live", string> = {
  pending: "Waiting for review",
  changes_requested: "Changes requested",
  accepted: "Accepted",
  rejected: "Not accepted",
  live: "Live",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/London",
});

function preview(stem: string, max = 120): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

async function MyQuestions() {
  const mine = await getMySubmissions();
  if (!mine.ok) {
    return (
      <p className="notice">
        {mine.reason === "logged-out"
          ? "Please log in to see your questions."
          : "Your questions can't be loaded right now. If the site was just updated, the database may still need setting up."}
      </p>
    );
  }

  if (mine.submissions.length === 0) {
    return (
      <div className="stack">
        <p>You haven&apos;t written any questions yet.</p>
        <p>
          <Link href="/submit" className="button">
            Write a question
          </Link>
        </p>
      </div>
    );
  }

  const bankIds = new Set((await getAllQuestions()).map((q) => q.id));
  const anyLive = mine.submissions.some((s) => bankIds.has(s.question_id));
  const [answers, ratings] = anyLive ? await Promise.all([getAnswerStats(), getRatingStats()]) : [new Map(), new Map()];

  return (
    <ul className="question-list">
      {mine.submissions.map((s) => {
        const live = bankIds.has(s.question_id);
        const status = live ? "live" : s.status;
        const topic = topicsOf(s.content)[0];
        const answered = answers.get(s.question_id);
        const rated = ratings.get(s.question_id);
        return (
          <li key={s.id} className="card stack submission">
            <div className="row spread small">
              <span className={`badge badge-status badge-${status}`}>{STATUS_LABEL[status]}</span>
              <span className="muted">
                {topic?.label ?? "No topic"} · sent {dateFormat.format(new Date(s.created_at))}
              </span>
            </div>
            <p className="submission-stem">{preview(s.content.stem)}</p>

            {s.reviewer_comment && (
              <blockquote className="reviewer-comment">
                <strong>Reviewer&apos;s comment:</strong> {s.reviewer_comment}
              </blockquote>
            )}

            {live && (
              <p className="small muted">
                {answered
                  ? `${answered.people} people answered · ${answered.correct} right first time`
                  : "Not answered yet"}
                {rated &&
                  ` · rated ${rated.meanStars.toFixed(1)}★ by ${rated.count} (quality ${qualityScore(rated).toFixed(2)})`}
              </p>
            )}

            <div className="row small">
              {live && <Link href={`/questions/${s.question_id}`}>View question</Link>}
              {(s.status === "pending" || s.status === "changes_requested") && !live && (
                <Link href={`/my-questions/${s.id}/edit`}>Edit</Link>
              )}
              {s.pull_request_url && <a href={s.pull_request_url}>Pull request on GitHub</a>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function MyQuestionsPage() {
  return (
    <main className="container">
      <div className="row spread">
        <h1>My questions</h1>
        <Link href="/submit" className="button button-secondary">
          Write a question
        </Link>
      </div>
      <Suspense fallback={<p className="muted">Loading your questions…</p>}>
        <MyQuestions />
      </Suspense>
    </main>
  );
}
