import Link from "next/link";
import { encodeSession, type SessionMode } from "@/lib/practice/session";
import { restartPractice } from "../actions";

export type ResultRow = { id: string; preview: string; correct: boolean | undefined };

/**
 * A session's results: the score, one line per question and what to do next. Shared by
 * normal sessions (answers from the database) and incognito ones (answers from this
 * browser, 39.4). No hooks, so it renders on the server or in the browser.
 */
export function ResultsView({ rows, mode }: { rows: ResultRow[]; mode: SessionMode }) {
  const answered = rows.filter((r) => r.correct !== undefined);
  const right = answered.filter((r) => r.correct);
  const wrongIds = answered.filter((r) => r.correct === false).map((r) => r.id);

  return (
    <div className="stack">
      {mode === "incognito" && (
        <p className="notice notice-info">Incognito session: none of these answers were saved to your account.</p>
      )}
      <p className="stat">
        {right.length} of {rows.length} correct
        {answered.length < rows.length && (
          <span className="muted small"> ({rows.length - answered.length} not answered)</span>
        )}
      </p>

      {/* One line per question: the text is cut with … and the coloured label has its own column (33.10). */}
      <ol className="result-list">
        {rows.map(({ id, preview, correct }) => {
          const status = correct === undefined ? "skipped" : correct ? "correct" : "wrong";
          return (
            <li key={id}>
              <Link href={`/questions/${id}`} className="result-question">
                {preview}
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
            {/* An incognito retry stays incognito. */}
            <input type="hidden" name="mode" value={mode} />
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
