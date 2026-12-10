import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/user";
import { decodeSession, parseMode, parseStartedAt } from "@/lib/practice/session";
import { MAX_SESSION } from "@/lib/practice/select";
import { getAllQuestions } from "@/lib/questions/data";
import { optionEntries } from "@/lib/questions/types";
import { ExamRunner, type ExamQuestion } from "./ExamRunner";

export const metadata: Metadata = { title: "Exam · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Exam mode (39.14). Only the stems, images and options go to the browser: the answers
 * and explanations come back from submitExam once the whole set is submitted.
 */
async function Exam({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) return <p className="notice">Please log in to take an exam.</p>;

  const all = await getAllQuestions();
  const byId = new Map(all.map((q) => [q.id, q]));
  const ids = decodeSession(first(params.session), new Set(byId.keys())).slice(0, MAX_SESSION);
  if (ids.length === 0) {
    return (
      <p>
        There&apos;s no exam to show. <Link href="/practice">Start one from Practise</Link>.
      </p>
    );
  }

  const questions: ExamQuestion[] = ids.map((id) => {
    const q = byId.get(id)!;
    return { id, stem: q.stem, image: q.image ?? null, options: optionEntries(q) };
  });
  return (
    <ExamRunner
      questions={questions}
      session={ids.join(".")}
      startedAt={parseStartedAt(first(params.t))}
      incognito={parseMode(first(params.mode)) === "incognito"}
    />
  );
}

export default function ExamPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="container wide stack">
      <h1 className="visually-hidden">Exam</h1>
      <Suspense fallback={<p className="muted">Loading the exam…</p>}>
        <Exam searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
