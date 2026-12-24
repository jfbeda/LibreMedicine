import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { START_PATH } from "@/lib/auth/routes";
import { checkAnswer } from "@/lib/questions/answer";
import { getListedQuestions } from "@/lib/questions/data";
import { parseTasterAnswers } from "@/lib/try/session";
import { SaveTasterForm } from "./SaveTasterForm";

export const metadata: Metadata = { title: "Save your taster answers · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Where the taster's sign-up and sign-in links lead (48.1): /practice/taster?q=<ids>&a=<letters>.
 * Signed-in only (the proxy sends anyone else to log in first, then back here). Nothing
 * is saved until the button is pressed, so following a link can't add answers by itself.
 */
async function Content({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = first(params.q) ?? "";
  const a = first(params.a) ?? "";
  const { questions } = await getListedQuestions();
  const byId = new Map(questions.map((question) => [question.id, question]));
  const answers = parseTasterAnswers({ q, a }, new Set(byId.keys()));

  if (answers.length === 0) {
    return (
      <>
        <p>There are no taster answers to save here.</p>
        <p>
          <Link href={START_PATH}>Go to Practise</Link>
        </p>
      </>
    );
  }

  const right = answers.filter(({ id, chosen }) => checkAnswer(byId.get(id)!, chosen)?.correct).length;
  return (
    <>
      <p>
        You answered {answers.length === 1 ? "1 question" : `${answers.length} questions`} in the taster and got {right}{" "}
        right. Save {answers.length === 1 ? "it" : "them"} to your progress, so you can practise just the questions you
        haven&apos;t answered.
      </p>
      <SaveTasterForm q={q} a={a} count={answers.length} />
    </>
  );
}

export default function SaveTasterPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="container reading stack">
      <h1>Save your taster answers</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
