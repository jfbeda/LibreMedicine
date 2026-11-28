import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getListedQuestions } from "@/lib/questions/data";
import { topicSummaries } from "@/lib/questions/topics";
import { TopicCardProgress } from "./TopicCardProgress";

export const metadata: Metadata = { title: "Topics · LibreMedicine" };

export default async function TopicsPage() {
  const topics = topicSummaries((await getListedQuestions()).questions);

  return (
    <main className="container wide">
      <h1>Topics</h1>
      <p>
        <Link href="/tags">Browse all tags</Link>
      </p>
      <ul className="topic-grid">
        {topics.map((t) => (
          <li key={t.tag}>
            <Link href={`/topics/${t.tag}`} className="card card-link">
              <span className="card-title">{t.label}</span>
              <span className="muted small">
                {t.total} {t.total === 1 ? "question" : "questions"}
              </span>
              <Suspense fallback={null}>
                <TopicCardProgress tag={t.tag} />
              </Suspense>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
