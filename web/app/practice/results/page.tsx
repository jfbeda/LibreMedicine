import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { decodeSession, encodeSession, parseStartedAt } from "@/lib/practice/session";
import { getMyAttempts } from "@/lib/progress/data";
import { latestAttempts } from "@/lib/progress/summary";
import { getAllQuestions } from "@/lib/questions/data";
import { restartPractice } from "../actions";
import { ClearSavedSession } from "./ClearSavedSession";

export const metadata: Metadata = { title: "Results · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function preview(stem: string, max = 160): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** Reads the session from the URL and the user's attempts, so it renders inside Suspense. */
async function Results({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const questions = await getAllQuestions();
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ids = decodeSession(first(params.session), new Set(byId.keys()));
  const startedAt = parseStartedAt(first(params.t));

  if (ids.length === 0) {
    return (
      <p>
        There&apos;s no session to show. <Link href="/practice">Start a new one</Link>.
      </p>
    );
  }

  const mine = await getMyAttempts();
  if (!mine.ok) {
    return <p className="notice">Your answers can&apos;t be loaded right now, so the results aren&apos;t available.</p>;
  }

  // Latest answer to each question given since the session started.
  const latest = latestAttempts(mine.attempts.filter((a) => Date.parse(a.created_at) >= startedAt - 1000));
  const rows = ids.map((id) => ({ question: byId.get(id)!, attempt: latest.get(id) }));
  const answered = rows.filter((r) => r.attempt);
  const right = answered.filter((r) => r.attempt!.correct);
  const wrongIds = answered.filter((r) => !r.attempt!.correct).map((r) => r.question.id);

  return (
    <div className="stack">
      <p className="stat">
        {right.length} of {ids.length} correct
        {answered.length < ids.length && (
          <span className="muted small"> ({ids.length - answered.length} not answered)</span>
        )}
      </p>

      {/* One line per question: the text is cut with … and the coloured label has its own column (33.10). */}
      <ol className="result-list">
        {rows.map(({ question, attempt }) => {
          const status = !attempt ? "skipped" : attempt.correct ? "correct" : "wrong";
          return (
            <li key={question.id}>
              <Link href={`/questions/${question.id}`} className="result-question">
                {preview(question.stem)}
              </Link>
              <span className={`result-status result-status-${status} small`}>
                {status === "correct" ? "Correct" : status === "wrong" ? "Incorrect" : "Not answered"}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="row">
        {wrongIds.length > 0 && (
          <form action={restartPractice}>
            <input type="hidden" name="session" value={encodeSession(wrongIds)} />
            <button type="submit" className="button">
              Retry the {wrongIds.length} I got wrong
            </button>
          </form>
        )}
        <Link href="/practice" className="button button-secondary">
          New session
        </Link>
        <Link href="/progress">My progress</Link>
      </div>
    </div>
  );
}

export default function ResultsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="container">
      <h1>Session results</h1>
      <ClearSavedSession />
      <Suspense fallback={<p className="muted">Loading your results…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
