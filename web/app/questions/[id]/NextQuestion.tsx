"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export type TopicNext = { tag: string; label: string; nextId: string | null };

/**
 * "Next question" within the topic the user came from (?topic=...), falling back
 * to the question's first topic. Reads the URL, so it renders inside Suspense.
 */
export function NextQuestion({ topics }: { topics: TopicNext[] }) {
  const fromTopic = useSearchParams().get("topic");
  const current = topics.find((t) => t.tag === fromTopic) ?? topics[0];
  if (!current) return null;

  return (
    <div className="row spread">
      <Link href={`/topics/${current.tag}`}>← Back to {current.label}</Link>
      {current.nextId ? (
        <Link href={`/questions/${current.nextId}?topic=${current.tag}`} className="button">
          Next question →
        </Link>
      ) : (
        <span className="muted">Last question in {current.label}</span>
      )}
    </div>
  );
}
