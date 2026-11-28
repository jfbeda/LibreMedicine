"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { decodeSession, sessionPosition } from "@/lib/practice/session";

/** A tag the reader can follow from this question; `featured` = a specialty, safe to name before answering. */
export type TopicNext = { tag: string; label: string; featured: boolean; nextId: string | null };

/** Reads ?session= and ?t= from the URL and finds this question's place in the session. */
function useSession(questionId: string) {
  const params = useSearchParams();
  const session = params.get("session");
  const t = params.get("t") ?? "";
  const ids = decodeSession(session);
  const position = sessionPosition(ids, questionId);
  return position ? { ...position, query: `session=${session}&t=${encodeURIComponent(t)}` } : null;
}

/** "Question 3 of 10" at the top of the page during a practice session. */
export function SessionProgress({ questionId }: { questionId: string }) {
  const s = useSession(questionId);
  if (!s) return null;
  return (
    <p className="row spread small">
      <span>
        <strong>
          Question {s.index + 1} of {s.total}
        </strong>
      </span>
      <Link href="/practice">End session</Link>
    </p>
  );
}

/**
 * "Next question" at the bottom of the page. In a practice session it follows the
 * session and ends at the results; otherwise it follows the tag the user came from
 * (?topic=..., any tag), falling back to the question's first featured specialty.
 * Reads the URL, so it renders inside Suspense.
 */
export function NextQuestion({ questionId, topics }: { questionId: string; topics: TopicNext[] }) {
  const s = useSession(questionId);
  const fromTopic = useSearchParams().get("topic");

  if (s) {
    return (
      <div className="row spread">
        <Link href="/practice">← Practise something else</Link>
        {s.nextId ? (
          <Link href={`/questions/${s.nextId}?${s.query}`} className="button">
            Next question →
          </Link>
        ) : (
          <Link href={`/practice/results?${s.query}`} className="button">
            See results →
          </Link>
        )}
      </div>
    );
  }

  const current = topics.find((t) => t.tag === fromTopic) ?? topics.find((t) => t.featured);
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
