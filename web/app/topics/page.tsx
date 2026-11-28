import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getTagCounts } from "@/lib/questions/data";
import { TOP_TAGS_MIN_COUNT, topicSections, type TopicSummary } from "@/lib/questions/topics";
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

/** Featured specialties, then the community's most used other tags (task 20.3). */
export default async function TopicsPage() {
  const { specialties, topTags } = topicSections(await getTagCounts());

  return (
    <main className="container wide stack">
      <h1>Topics</h1>

      <section aria-labelledby="specialties" className="stack">
        <h2 id="specialties">Specialties</h2>
        <TopicGrid topics={specialties} />
      </section>

      <section aria-labelledby="top-tags" className="stack">
        <h2 id="top-tags">Top tags</h2>
        <p className="muted small">
          The most used other tags, on at least {TOP_TAGS_MIN_COUNT} questions each.
        </p>
        {topTags.length > 0 ? (
          <TopicGrid topics={topTags} />
        ) : (
          <p className="muted">No other tag is on {TOP_TAGS_MIN_COUNT} questions yet.</p>
        )}
      </section>

      <p>
        <Link href="/tags">Browse all tags</Link>
      </p>
    </main>
  );
}
