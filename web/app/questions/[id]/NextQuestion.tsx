"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { sessionFromUrl } from "@/lib/practice/saved-session";
import { clearSavedSession, saveSession } from "@/lib/practice/saved-session-store";
import { decodeSession, parseMode, sessionPosition } from "@/lib/practice/session";
import { chooseBack } from "@/lib/questions/back";

/** A tag the reader can follow from this question. */
export type TopicNext = { tag: string; label: string; nextId: string | null };

/** Reads ?session= and ?t= from the URL and finds this question's place in the session. */
function useSession(questionId: string) {
  const params = useSearchParams();
  const session = params.get("session");
  const t = params.get("t") ?? "";
  const mode = parseMode(params.get("mode"));
  const ids = decodeSession(session);
  const position = sessionPosition(ids, questionId);
  const modePart = mode === "normal" ? "" : `&mode=${mode}`;
  return position ? { ...position, mode, query: `session=${session}&t=${encodeURIComponent(t)}${modePart}` } : null;
}

/**
 * "Question 3 of 10" at the top of the page during a practice session. It also saves
 * your place in the browser, so the header's Practise link can bring you back (26.4).
 */
export function SessionProgress({ questionId }: { questionId: string }) {
  const s = useSession(questionId);
  const params = useSearchParams();
  const sessionParam = params.get("session");
  const startedParam = params.get("t");
  const modeParam = params.get("mode");
  useEffect(() => {
    const saved = sessionFromUrl(questionId, sessionParam, startedParam, Date.now(), modeParam);
    if (saved) saveSession(saved);
  }, [questionId, sessionParam, startedParam, modeParam]);
  if (!s) return null;
  return (
    <p className="row spread small">
      <span>
        <strong>
          Question {s.index + 1} of {s.total}
        </strong>
        {/* Always visible, so nobody forgets their answers aren't being saved (39.4). */}
        {s.mode === "incognito" && <span className="incognito-badge">Incognito: nothing is saved</span>}
      </span>
      <Link href="/practice" onClick={clearSavedSession}>
        End session
      </Link>
    </p>
  );
}

/**
 * "Next question" at the bottom of the page. In a practice session it follows the
 * session and ends at the results; from My questions (?from=my-questions, 24.7) it
 * links back there; otherwise it follows the tag the user came from (?topic=..., any
 * tag). Without one it shows nothing, rather than naming a tag that could give the
 * answer away (23.2). The choice is `chooseBack` (lib/questions/back.ts).
 * Reads the URL, so it renders inside Suspense.
 */
export function NextQuestion({ questionId, topics }: { questionId: string; topics: TopicNext[] }) {
  const s = useSession(questionId);
  const params = useSearchParams();
  const router = useRouter();
  const back = chooseBack({
    inSession: Boolean(s),
    from: params.get("from"),
    topic: params.get("topic"),
    tags: topics.map((t) => t.tag),
  });
  const current = back.kind === "topic" ? topics.find((t) => t.tag === back.tag) : undefined;

  // Where "Next question" (or "See results") leads, if anywhere.
  const nextHref =
    back.kind === "my-questions"
      ? null
      : s
        ? s.nextId
          ? `/questions/${s.nextId}?${s.query}`
          : `/practice/results?${s.query}`
        : current?.nextId
          ? `/questions/${current.nextId}?topic=${current.tag}`
          : null;

  // Start loading the next question while this one is being read (33.8), even if the
  // button is still below the fold, so it opens at once. Not the results page: loaded
  // now, it would miss the answer about to be given. Prefetching only runs in production.
  const prefetchNext = Boolean(nextHref?.startsWith("/questions/"));
  useEffect(() => {
    if (nextHref && prefetchNext) router.prefetch(nextHref);
  }, [router, nextHref, prefetchNext]);

  if (back.kind === "my-questions") {
    return (
      <p>
        <Link href={back.href}>← Back to {back.label}</Link>
      </p>
    );
  }

  if (s) {
    return (
      <div className="row spread">
        <Link href="/practice">← Practise something else</Link>
        <Link href={nextHref!} prefetch={prefetchNext ? true : null} className="button" data-shortcut-next>
          {s.nextId ? "Next question →" : "See results →"}
        </Link>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="row spread">
      <Link href={`/topics/${current.tag}`}>← Back to {current.label}</Link>
      {nextHref ? (
        <Link href={nextHref} prefetch className="button" data-shortcut-next>
          Next question →
        </Link>
      ) : (
        <span className="muted">Last question in {current.label}</span>
      )}
    </div>
  );
}
