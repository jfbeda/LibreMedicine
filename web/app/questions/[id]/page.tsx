import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Paragraphs } from "@/components/Paragraphs";
import { ReviewBadge } from "@/components/ReviewBadge";
import { getAllQuestions, getQuestion } from "@/lib/questions/data";
import { nextInTopic, topicsOf } from "@/lib/questions/topics";
import { isReviewed, optionEntries, type Question } from "@/lib/questions/types";
import { NextQuestion, type TopicNext } from "./NextQuestion";
import { QuestionPlayer } from "./QuestionPlayer";

type Params = Promise<{ id: string }>;

export async function generateStaticParams() {
  return (await getAllQuestions()).map((q) => ({ id: q.id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const q = await getQuestion(id);
  const topic = q ? topicsOf(q)[0]?.label : undefined;
  return { title: `${topic ? `${topic} question` : "Question"} · LibreMedicine` };
}

function Explanation({ q }: { q: Question }) {
  return (
    <>
      <section aria-labelledby="explanation" className="prose">
        <h2 id="explanation">Explanation</h2>
        <Paragraphs text={q.explanation} />
      </section>

      <section aria-labelledby="references">
        <h2 id="references">References</h2>
        {q.references.length > 0 ? (
          <ul>
            {q.references.map((r, i) => (
              <li key={i}>
                {r.url ? <a href={r.url}>{r.title}</a> : r.title} ({r.publisher}
                {r.year ? `, ${r.year}` : ""})
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No reference yet. This question needs one before it can be reviewed.</p>
        )}
      </section>

      <dl className="details small">
        <div>
          <dt>Location</dt>
          <dd>{q.location}</dd>
        </div>
        <div>
          <dt>Exam</dt>
          <dd>{q.exam}</dd>
        </div>
        <div>
          <dt>Author&apos;s difficulty estimate</dt>
          <dd>{q.difficulty_estimate} of 5</dd>
        </div>
        <div>
          <dt>Last reviewed</dt>
          <dd>{q.last_reviewed ?? "Never"}</dd>
        </div>
      </dl>
    </>
  );
}

export default async function QuestionPage({ params }: { params: Params }) {
  const { id } = await params;
  const all = await getAllQuestions();
  const q = all.find((question) => question.id === id);
  if (!q) notFound();

  const reviewed = isReviewed(q);
  const topics: TopicNext[] = topicsOf(q).map((t) => ({
    ...t,
    nextId: nextInTopic(all, t.tag, q.id)?.id ?? null,
  }));

  return (
    <main className="container stack">
      {reviewed ? (
        <p>
          <ReviewBadge reviewed />
        </p>
      ) : (
        <p className="notice notice-warning" role="note">
          <strong>
            <span aria-hidden="true">⚠ </span>UNREVIEWED DRAFT.{" "}
          </strong>
          Not yet checked by a clinician. Don&apos;t rely on it for study or clinical decisions.
        </p>
      )}

      <div className="prose stem">
        <Paragraphs text={q.stem} />
      </div>

      <QuestionPlayer options={optionEntries(q)} answer={q.answer} afterAnswer={<Explanation q={q} />} />

      <Suspense fallback={null}>
        <NextQuestion topics={topics} />
      </Suspense>
    </main>
  );
}
