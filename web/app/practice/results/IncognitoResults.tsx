"use client";

import { useSyncExternalStore } from "react";
import { incognitoAnswersFor, readIncognitoRaw, subscribeIncognito } from "@/lib/practice/incognito-store";
import { ResultsView, type ResultRow } from "./ResultsView";

/** Results of an incognito session (39.4), from the answers kept in this browser. */
export function IncognitoResults({
  questions,
  startedAt,
}: {
  questions: { id: string; preview: string }[];
  startedAt: number;
}) {
  // localStorage exists only in the browser: on the server (undefined) a loading line shows.
  const raw = useSyncExternalStore(subscribeIncognito, readIncognitoRaw, () => undefined);
  if (raw === undefined) return <p className="muted">Loading your results…</p>;
  const answers = incognitoAnswersFor(raw, startedAt);
  const rows: ResultRow[] = questions.map((q) => ({ ...q, correct: answers[q.id] }));
  return <ResultsView rows={rows} mode="incognito" />;
}
