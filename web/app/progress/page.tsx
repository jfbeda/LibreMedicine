import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BankProgress } from "@/components/BankProgress";
import { START_PATH } from "@/lib/auth/routes";
import { answeredIds } from "@/lib/progress/answered";
import { bankProgress } from "@/lib/progress/bank";
import { getMyAttempts } from "@/lib/progress/data";
import { accuracy, summarizeProgress } from "@/lib/progress/summary";
import { getAllQuestions, getListedQuestions } from "@/lib/questions/data";
import { firstTagOf } from "@/lib/questions/topics";
import { TagProgressTable } from "./TagProgressTable";

export const metadata: Metadata = { title: "My progress · LibreMedicine" };

function percent(t: { answered: number; correct: number }) {
  return `${Math.round(accuracy(t) * 100)}%`;
}

function preview(stem: string, max = 90): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});

/** Reads the user's attempts, so it renders inside Suspense. */
async function Progress() {
  const [questions, mine, listed] = await Promise.all([getAllQuestions(), getMyAttempts(), getListedQuestions()]);

  if (!mine.ok) {
    return (
      <p className="notice">
        {mine.reason === "logged-out"
          ? "Please log in to see your progress."
          : "Your progress can't be loaded right now. If the site was just updated, the database may still need setting up."}
      </p>
    );
  }

  const s = summarizeProgress(questions, mine.attempts);

  if (s.answered === 0) {
    return (
      <div className="stack">
        <p>You haven&apos;t answered any questions yet. Your results will appear here.</p>
        <p>
          <Link href={START_PATH} className="button">
            Start questions
          </Link>
        </p>
      </div>
    );
  }

  const bank = bankProgress(
    answeredIds(mine.attempts),
    listed.questions.map((q) => q.id),
  );

  return (
    <div className="stack">
      <BankProgress progress={bank} />
      <dl className="stat-row">
        <div className="card">
          <dt className="muted small">Questions answered</dt>
          <dd className="stat">
            {s.answered} <span className="muted small">of {questions.length}</span>
          </dd>
        </div>
        <div className="card">
          <dt className="muted small">Correct (latest attempt)</dt>
          <dd className="stat">
            {s.correct} <span className="muted small">({percent(s)})</span>
          </dd>
        </div>
        <div className="card">
          <dt className="muted small">To revisit</dt>
          <dd className="stat">{s.revisit.length}</dd>
        </div>
      </dl>

      <TagProgressTable rows={s.tags} />

      <section aria-labelledby="revisit">
        <h2 id="revisit">To revisit</h2>
        {s.revisit.length === 0 ? (
          <p className="muted">Nothing to revisit: your latest answer to every question was right.</p>
        ) : (
          <ul className="question-list">
            {s.revisit.map((q) => {
              // You've answered it before, so naming its first tag gives nothing away.
              const topic = firstTagOf(q);
              return (
                <li key={q.id}>
                  <Link href={`/questions/${q.id}`} className="card card-link">
                    {topic && <span className="muted small">{topic.label}</span>}
                    <span>{preview(q.stem)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="history">
        <h2 id="history">Recent answers</h2>
        <ul className="history">
          {s.recent.map(({ attempt, question }, i) => (
            <li key={i} className={`row spread ${attempt.correct ? "history-correct" : "history-wrong"}`}>
              <span>
                <span aria-hidden="true" className="history-mark">
                  {attempt.correct ? "✓" : "✗"}
                </span>{" "}
                <span className="visually-hidden">{attempt.correct ? "Correct: " : "Incorrect: "}</span>
                {question ? (
                  <Link href={`/questions/${question.id}`}>{preview(question.stem, 60)}</Link>
                ) : (
                  <span className="muted">A question that has since been removed</span>
                )}
              </span>
              <span className="muted small">{dateFormat.format(new Date(attempt.created_at))}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function ProgressPage() {
  return (
    <main className="container">
      <h1>My progress</h1>
      <Suspense fallback={<p className="muted">Loading your progress…</p>}>
        <Progress />
      </Suspense>
    </main>
  );
}
