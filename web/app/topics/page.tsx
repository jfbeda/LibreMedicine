import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getTagCounts } from "@/lib/questions/data";
import { tagSummaries, topTagSummaries, type TopicSummary } from "@/lib/questions/topics";
import { TopicCardProgress } from "./TopicCardProgress";

export const metadata: Metadata = { title: "Topics · LibreMedicine" };

function TopicGrid({ topics }: { topics: TopicSummary[] }) {
  return (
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
  );
}

/**
 * The most used tags, each with your progress (task 23.2: one list, no fixed specialties).
 * A specialty is just a tag like `paediatrics`. Every tag is on the Tags page.
 */
export default async function TopicsPage() {
  const counts = await getTagCounts();
  const topTags = topTagSummaries(counts);
  const more = tagSummaries(counts).length - topTags.length;

  return (
    <main className="container wide stack">
      <h1>Topics</h1>
      <p className="muted reading">
        Questions are tagged by the people who write and edit them, for example with the specialty and the condition.
        The most used tags come first. Or see <Link href="/questions">every question, most answered first</Link>.
      </p>
      {topTags.length > 0 ? <TopicGrid topics={topTags} /> : <p className="muted">No questions are tagged yet.</p>}
      <p>
        <Link href="/tags">{more > 0 ? `Browse all tags (${more} more)` : "Browse all tags"}</Link> ·{" "}
        <Link href="/questions">All questions</Link>
      </p>
    </main>
  );
}
