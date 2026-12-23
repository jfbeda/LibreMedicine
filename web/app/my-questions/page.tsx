import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/user";
import { getAnswerStats, getRatingStats } from "@/lib/quality/data";
import { qualityScore } from "@/lib/quality/wilson";
import { questionHrefFromMyQuestions } from "@/lib/questions/back";
import { getBank } from "@/lib/questions/data";
import { mySummary } from "@/lib/questions/my-summary";
import { tagLabel } from "@/lib/questions/tags";
import { firstTagOf } from "@/lib/questions/topics";
import type { Question } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";
import { draftTitle } from "@/lib/submissions/drafts";
import { DeleteDraftButton } from "./DeleteDraftButton";

export const metadata: Metadata = { title: "My questions · LibreMedicine" };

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

/**
 * The caller's unfinished questions (41.7), most recently saved first, each with a link to
 * carry on writing and a delete button. Nothing shows when there are none, or before 0036 runs.
 */
async function MyDrafts() {
  if (!(await getCurrentUser())) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("question_drafts")
    .select("id, content, updated_at")
    .order("updated_at", { ascending: false });
  if (error || !data || data.length === 0) return null;
  return (
    <>
      <section aria-labelledby="my-drafts" className="stack">
        <h2 id="my-drafts">Drafts</h2>
        <p className="small muted">Only you can see these. They join the bank when you submit them.</p>
        <ul className="question-list">
          {data.map((d) => {
            const title = draftTitle(d.content);
            return (
              <li key={d.id} className="card stack submission">
                <p className="small muted">Last saved {dateFormat.format(new Date(d.updated_at))}</p>
                <p className="submission-stem">{title}</p>
                <p className="small row">
                  <Link href={`/submit?draft=${d.id}`}>
                    Continue writing
                    <span className="visually-hidden">: {title}</span>
                  </Link>
                  <DeleteDraftButton draftId={d.id} title={title} />
                </p>
              </li>
            );
          })}
        </ul>
      </section>
      {/* Only with drafts above, so the two lists are told apart. */}
      <h2>Your questions</h2>
    </>
  );
}

async function MyQuestions() {
  if (!(await getCurrentUser())) return <p className="notice">Please log in to see your questions.</p>;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_questions");
  if (error) {
    return (
      <p className="notice">
        Your questions can&apos;t be loaded right now. If the site was just updated, the database may still need setting
        up.
      </p>
    );
  }
  if (!data || data.length === 0) {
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

  const [answers, ratings, bank] = await Promise.all([getAnswerStats(), getRatingStats(), getBank()]);
  // Counted from the same rows as the list below (24.11), hidden and deleted ones included.
  const { total, topTags } = mySummary(data.map((row) => row.content as unknown as Question));

  return (
    <div className="stack">
      <section aria-labelledby="my-summary" className="stack">
        <h2 id="my-summary" className="visually-hidden">
          Summary
        </h2>
        <p>
          You&apos;ve written <strong>{total}</strong> {total === 1 ? "question" : "questions"}.
        </p>
        {topTags.length > 0 && (
          <p className="small">
            Your top {topTags.length === 1 ? "tag" : "tags"}:{" "}
            {topTags.map((t, i) => (
              <span key={t.tag}>
                {i > 0 && ", "}
                <Link href={`/topics/${t.tag}`}>{tagLabel(t.tag)}</Link> {t.count}
              </span>
            ))}
          </p>
        )}
      </section>
      <ul className="question-list">
        {data.map((row) => {
          const q = row.content as unknown as Question;
          const answered = answers.get(row.id);
          const rated = ratings.get(row.id);
          const deleted = bank.deletedIds.has(row.id);
          return (
            <li key={row.id} className="card stack submission">
              <div className="row spread small">
                <span className="muted">
                  {firstTagOf(q)?.label ?? "No tags"} · added {dateFormat.format(new Date(row.created_at))}
                  {row.version > 1 && ` · edited ${row.version - 1} time${row.version === 2 ? "" : "s"}`}
                </span>
                {deleted ? (
                  <span className="badge">Deleted by an admin</span>
                ) : (
                  row.hidden && <span className="badge">Hidden by an admin</span>
                )}
              </div>
              <p className="submission-stem">{preview(q.stem ?? "")}</p>
              <p className="small muted">
                {answered
                  ? `${answered.people} people answered · ${answered.correct} right first time`
                  : "Not answered yet"}
                {rated &&
                  ` · rated ${rated.meanStars.toFixed(1)}★ by ${rated.count} (quality ${qualityScore(rated).toFixed(2)})`}
              </p>
              {!row.hidden && !deleted && (
                <p className="small">
                  <Link href={questionHrefFromMyQuestions(row.id)}>View question</Link>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function MyQuestionsPage() {
  return (
    <main className="container">
      <h1>My questions</h1>
      <Suspense fallback={null}>
        <MyDrafts />
      </Suspense>
      <Suspense fallback={<p className="muted">Loading your questions…</p>}>
        <MyQuestions />
      </Suspense>
    </main>
  );
}
