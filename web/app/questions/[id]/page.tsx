import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PreviousAttempt } from "@/components/AnsweredCue";
import { ImageCredit } from "@/components/ImageCredit";
import { Paragraphs } from "@/components/Paragraphs";
import { DISCLAIMER } from "@/lib/disclaimer";
import { QUESTION_IMAGE_ALT } from "@/lib/images/image";
import { authorName } from "@/lib/questions/author";
import { getAllQuestions, getQuestion } from "@/lib/questions/data";
import { nextInTopic, tagsOf } from "@/lib/questions/topics";
import { optionEntries } from "@/lib/questions/types";
import { AdminTools } from "./AdminTools";
import { NextQuestion, SessionProgress, type TopicNext } from "./NextQuestion";
import { QuestionPlayer } from "./QuestionPlayer";
import { ReportError } from "./ReportError";
import { ShareButton } from "./ShareButton";
import { WithdrawnGate } from "./WithdrawnGate";

type Params = Promise<{ id: string }>;

export async function generateStaticParams() {
  return (await getAllQuestions()).map((q) => ({ id: q.id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  // No tag in the title: a condition tag could give the answer away (23.2).
  return { title: (await getQuestion(id)) ? "Question · LibreMedicine" : "Question not found · LibreMedicine" };
}

export default async function QuestionPage({ params }: { params: Params }) {
  const { id } = await params;
  const all = await getAllQuestions();
  const q = all.find((question) => question.id === id);
  if (!q) notFound();

  // Any of the question's tags can be followed (?topic=asthma from /topics/asthma). No tag is
  // named unless the reader came from it: a condition tag could give the answer away (23.2).
  const topics: TopicNext[] = tagsOf(q).map((t) => ({
    ...t,
    nextId: nextInTopic(all, t.tag, q.id)?.id ?? null,
  }));

  return (
    <main className="container wide stack question-page">
      <h1 className="visually-hidden">Question</h1>
      <Suspense fallback={null}>
        <SessionProgress questionId={q.id} />
      </Suspense>

      {/* "You answered this before, on …" (25.3): the date only, never whether it was right. */}
      <Suspense fallback={null}>
        <PreviousAttempt questionId={q.id} />
      </Suspense>

      <Suspense fallback={<p className="muted">Loading the question…</p>}>
        <WithdrawnGate questionId={q.id}>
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
          <QuestionPlayer questionId={q.id} options={optionEntries(q)} />
        </WithdrawnGate>
      </Suspense>

      <Suspense fallback={null}>
        <NextQuestion questionId={q.id} topics={topics} />
      </Suspense>

      <div className="reading stack">
        <p className="small muted">{DISCLAIMER}</p>
        {/* Who wrote it (24.2). Below the question, so it's seen mostly after answering; the name doesn't hint at the answer. */}
        <p className="small">
          Question by {authorName(q.author)}.{" "}
          <span className="muted">
            Later edits are listed in its <Link href={`/questions/${q.id}/history`}>history</Link>.
          </span>
        </p>
        <p className="row small">
          <Link href={`/questions/${q.id}/edit`}>Edit this question</Link>
          <Link href={`/questions/${q.id}/history`}>History</Link>
          <ShareButton questionId={q.id} />
        </p>
        <ReportError questionId={q.id} />
        <Suspense fallback={null}>
          <AdminTools questionId={q.id} />
        </Suspense>
      </div>
    </main>
  );
}
