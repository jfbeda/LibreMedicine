import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ImageCredit } from "@/components/ImageCredit";
import { Paragraphs } from "@/components/Paragraphs";
import { loginModeHref } from "@/lib/auth/login-mode";
import { DISCLAIMER } from "@/lib/disclaimer";
import { QUESTION_IMAGE_ALT } from "@/lib/images/image";
import { getListedQuestions } from "@/lib/questions/data";
import { optionEntries } from "@/lib/questions/types";
import { isTryFinished, parseTryState, pickTryQuestions, type TryState } from "@/lib/try/session";
import { TryPlayer } from "./TryPlayer";

export const metadata: Metadata = { title: "Try 10 questions · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const SIGN_UP_PITCH = "Sign up to keep practising, track your progress and write questions.";

/**
 * "Try 10 questions without signing up" (26.2), for logged-out visitors (signed-in
 * people are sent to Practise by the proxy). Nothing is saved; the place and score
 * are in the URL (lib/try/session.ts). Reads the URL, so it renders inside Suspense.
 */
async function TryContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { questions, community } = await getListedQuestions();
  const state: TryState = parseTryState(
    { q: first(params.q), n: first(params.n), c: first(params.c) },
    new Set(questions.map((q) => q.id)),
  ) ?? { ids: pickTryQuestions(questions, community.ratings), index: 0, correct: 0 };

  if (state.ids.length === 0) {
    return <p className="notice">There are no questions to try yet. Please come back soon.</p>;
  }

  if (isTryFinished(state)) {
    return (
      <div className="stack reading">
        <h2>
          You got {state.correct} of {state.ids.length} right
        </h2>
        <p>Thanks for trying LibreMedicine. These answers weren&apos;t saved.</p>
        <p className="notice">{SIGN_UP_PITCH}</p>
        <p className="row">
          <Link href={loginModeHref("signup")} className="button button-large">
            Create a free account
          </Link>
          <Link href={loginModeHref("signin")}>I already have an account</Link>
        </p>
      </div>
    );
  }

  const q = questions.find((question) => question.id === state.ids[state.index])!;
  return (
    <>
      <p className="row spread small">
        <strong>
          Question {state.index + 1} of {state.ids.length}
        </strong>
        <span className="muted">
          Not saved. <Link href={loginModeHref("signup")}>Sign up</Link> to keep your progress.
        </span>
      </p>
      <div className="prose stem reading">
        <Paragraphs text={q.stem} />
        {q.image && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- user images from our own storage bucket */}
            <img src={q.image.url} alt={QUESTION_IMAGE_ALT} className="question-image" loading="lazy" />
            <ImageCredit image={q.image} />
          </>
        )}
      </div>
      {/* Only the stem and options go to the browser; the answer comes back after submitting. */}
      <TryPlayer questionId={q.id} options={optionEntries(q)} state={state} />
    </>
  );
}

export default function TryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="container wide stack question-page">
      <h1 className="visually-hidden">Try 10 questions</h1>
      <Suspense fallback={<p className="muted">Loading the questions…</p>}>
        <TryContent searchParams={searchParams} />
      </Suspense>
      <p className="small muted reading">{DISCLAIMER}</p>
    </main>
  );
}
