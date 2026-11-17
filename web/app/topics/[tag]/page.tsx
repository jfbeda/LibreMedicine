import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllQuestions, getListedQuestions } from "@/lib/questions/data";
import { rankQuestions } from "@/lib/quality/ranking";
import { questionsForTopic, topicLabel, topicSummaries } from "@/lib/questions/topics";
import { QuestionList, type QuestionListItem } from "./QuestionList";

type Params = Promise<{ tag: string }>;

export async function generateStaticParams() {
  return topicSummaries(await getAllQuestions()).map((t) => ({ tag: t.tag }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { tag } = await params;
  return { title: `${topicLabel(tag) ?? "Topic"} · LibreMedicine` };
}

/** First sentence-ish of the stem, for the list. */
function preview(stem: string, max = 140): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

export default async function TopicPage({ params }: { params: Params }) {
  const { tag } = await params;
  const label = topicLabel(tag);
  if (!label) notFound();

  // Best-rated first (new questions in the middle); hidden and out-of-rotation questions left out.
  const { questions: listed, community } = await getListedQuestions();
  const questions = rankQuestions(questionsForTopic(listed, tag), community.ratings);
  if (questions.length === 0) notFound();

  const items: QuestionListItem[] = questions.map((q) => ({
    id: q.id,
    difficulty: q.difficulty_estimate,
    preview: preview(q.stem),
  }));

  return (
    <main className="container">
      <p className="small">
        <Link href="/topics">← Topics</Link>
      </p>
      <h1>
        {label}{" "}
        <span className="muted small">
          · {questions.length} {questions.length === 1 ? "question" : "questions"}
        </span>
      </h1>
      <QuestionList tag={tag} items={items} />
    </main>
  );
}
