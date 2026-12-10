import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { decodeSession, parseMode, parseStartedAt } from "@/lib/practice/session";
import { getMyAttempts } from "@/lib/progress/data";
import { latestAttempts } from "@/lib/progress/summary";
import { getAllQuestions } from "@/lib/questions/data";
import { ClearSavedSession } from "./ClearSavedSession";
import { IncognitoResults } from "./IncognitoResults";
import { ResultsView, type ResultRow } from "./ResultsView";

export const metadata: Metadata = { title: "Results · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function preview(stem: string, max = 160): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** Reads the session from the URL and the user's attempts, so it renders inside Suspense. */
async function Results({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const questions = await getAllQuestions();
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ids = decodeSession(first(params.session), new Set(byId.keys()));
  const startedAt = parseStartedAt(first(params.t));

  if (ids.length === 0) {
    return (
      <p>
        There&apos;s no session to show. <Link href="/practice">Start a new one</Link>.
      </p>
    );
  }

  // Incognito (39.4): nothing was saved, so the answers come from this browser.
  if (parseMode(first(params.mode)) === "incognito") {
    return (
      <IncognitoResults
        questions={ids.map((id) => ({ id, preview: preview(byId.get(id)!.stem) }))}
        startedAt={startedAt}
      />
    );
  }

  const mine = await getMyAttempts();
  if (!mine.ok) {
    return <p className="notice">Your answers can&apos;t be loaded right now, so the results aren&apos;t available.</p>;
  }

  // Latest answer to each question given since the session started.
  const latest = latestAttempts(mine.attempts.filter((a) => Date.parse(a.created_at) >= startedAt - 1000));
  const rows: ResultRow[] = ids.map((id) => ({
    id,
    preview: preview(byId.get(id)!.stem),
    correct: latest.get(id)?.correct,
  }));
  return <ResultsView rows={rows} mode="normal" />;
}

export default function ResultsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="container">
      <h1>Session results</h1>
      <ClearSavedSession />
      <Suspense fallback={<p className="muted">Loading your results…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
