import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllQuestions } from "@/lib/questions/data";
import { questionsForTopic, topicLabel, topicSummaries } from "@/lib/questions/topics";
import { isReviewed } from "@/lib/questions/types";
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

  const questions = questionsForTopic(await getAllQuestions(), tag);
  if (questions.length === 0) notFound();

  const items: QuestionListItem[] = questions.map((q) => ({
    id: q.id,
    reviewed: isReviewed(q),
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
