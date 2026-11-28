import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllQuestions, getListedQuestions } from "@/lib/questions/data";
import { rankQuestions } from "@/lib/quality/ranking";
import { isAutoTag, TAG_PATTERN, tagCounts, tagLabel } from "@/lib/questions/tags";
import { questionsForTopic } from "@/lib/questions/topics";
import { QuestionList, type QuestionListItem } from "./QuestionList";

type Params = Promise<{ tag: string }>;

/** Every tag in the bank gets a page, not only the featured specialties (task 20.2). */
export async function generateStaticParams() {
  return tagCounts(await getAllQuestions()).map((t) => ({ tag: t.tag }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { tag } = await params;
  return { title: `${TAG_PATTERN.test(tag) ? tagLabel(tag) : "Tag"} · LibreMedicine` };
}

/** First sentence-ish of the stem, for the list. */
function preview(stem: string, max = 140): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

export default async function TopicPage({ params }: { params: Params }) {
  const { tag } = await params;
  if (!TAG_PATTERN.test(tag)) notFound();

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
      <p className="row small">
        <Link href="/topics">← Topics</Link>
        <Link href="/tags">All tags</Link>
      </p>
      <h1>
        {tagLabel(tag)}{" "}
        <span className="muted small">
          · {questions.length} {questions.length === 1 ? "question" : "questions"}
        </span>
      </h1>
      {!isAutoTag(tag) && (
        <p>
          {/* Opens Practise with this tag ticked, so a session can start from any tag (20.5). */}
          <Link href={`/practice?tag=${encodeURIComponent(tag)}`} className="button">
            Practise these questions
          </Link>
        </p>
      )}
      <QuestionList tag={tag} items={items} />
    </main>
  );
}
