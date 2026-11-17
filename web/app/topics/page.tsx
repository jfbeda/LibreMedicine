import type { Metadata } from "next";
import Link from "next/link";
import { getAllQuestions } from "@/lib/questions/data";
import { topicSummaries } from "@/lib/questions/topics";

export const metadata: Metadata = { title: "Topics · LibreMedicine" };

export default async function TopicsPage() {
  const topics = topicSummaries(await getAllQuestions());

  return (
    <main className="container wide">
      <h1>Topics</h1>
      <ul className="topic-grid">
        {topics.map((t) => (
          <li key={t.tag}>
            <Link href={`/topics/${t.tag}`} className="card card-link">
              <span className="card-title">{t.label}</span>
              <span className="muted small">
                {t.total} {t.total === 1 ? "question" : "questions"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
