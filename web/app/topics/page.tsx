import type { Metadata } from "next";
import Link from "next/link";
import { getAllQuestions } from "@/lib/questions/data";
import { topicSummaries } from "@/lib/questions/topics";
import { isReviewed } from "@/lib/questions/types";

export const metadata: Metadata = { title: "Topics · LibreMedicine" };

export default async function TopicsPage() {
  const questions = await getAllQuestions();
  const topics = topicSummaries(questions);
  const unreviewed = questions.filter((q) => !isReviewed(q)).length;

  return (
    <main className="container wide">
      <h1>Topics</h1>
      {unreviewed > 0 && (
        <p className="notice notice-warning">
          <strong>
            {unreviewed === questions.length
              ? "All questions are unreviewed drafts. "
              : `${unreviewed} of ${questions.length} questions are unreviewed drafts. `}
          </strong>
          Unreviewed questions have not been checked by a clinician, so don&apos;t rely on them for study or clinical
          decisions.
        </p>
      )}
      <ul className="topic-grid">
        {topics.map((t) => (
          <li key={t.tag}>
            <Link href={`/topics/${t.tag}`} className="card card-link">
              <span className="card-title">{t.label}</span>
              <span className="muted small">
                {t.total} {t.total === 1 ? "question" : "questions"}
                {t.unreviewed > 0 && ` · ${t.unreviewed} unreviewed`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
