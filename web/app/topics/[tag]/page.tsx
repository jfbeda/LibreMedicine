import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllQuestions, getListedQuestions, getTagDescriptions } from "@/lib/questions/data";
import { createClient } from "@/lib/supabase/server";
import { rankQuestions } from "@/lib/quality/ranking";
import { isAutoTag, isHiddenTag, TAG_PATTERN, tagCounts, tagLabel } from "@/lib/questions/tags";
import { questionsForTopic } from "@/lib/questions/topics";
import { estimateOf } from "@/lib/questions/types";
import { QuestionList, type QuestionListItem } from "./QuestionList";
import { TagDescription } from "./TagDescription";
import { FollowButton } from "@/app/tags/FollowButton";
import { getMyFollows } from "@/lib/questions/follows";

type Params = Promise<{ tag: string }>;

/** Every tag in the bank gets a page (task 20.2). */
export async function generateStaticParams() {
  return tagCounts(await getAllQuestions()).map((t) => ({ tag: t.tag }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { tag } = await params;
  return { title: `${TAG_PATTERN.test(tag) ? tagLabel(tag) : "Tag"} · LibreMedicine` };
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });

/** Earlier versions of the tag's description (20.7). Reads with the session, so it renders inside Suspense. */
async function DescriptionHistory({ tag }: { tag: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tag_description_history", { p_tag: tag });
  if (error || !data || data.length < 2) return null;
  return (
    <details className="small">
      <summary>Description history ({data.length} versions)</summary>
      <ol className="stack">
        {data.map((v) => (
          <li key={v.version}>
            <span className="muted">
              Version {v.version} · {v.editor_name} · {dateFormat.format(new Date(v.created_at))}
            </span>
            <br />
            {v.description || <em>(description removed)</em>}
          </li>
        ))}
      </ol>
    </details>
  );
}

/** Follow / Following for this tag (20.8). Reads the session, so it renders inside Suspense. */
async function FollowThisTag({ tag }: { tag: string }) {
  const { available, tags } = await getMyFollows();
  return available ? <FollowButton tag={tag} initial={tags.includes(tag)} /> : null;
}

/** First sentence-ish of the stem, for the list. */
function preview(stem: string, max = 140): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

export default async function TopicPage({ params }: { params: Params }) {
  const { tag } = await params;
  // Hidden working tags (flag-for-deletion) have no page; admins see them on Moderation (24.8).
  if (!TAG_PATTERN.test(tag) || isHiddenTag(tag)) notFound();

  // Best-rated first (new questions in the middle); hidden and out-of-rotation questions left out.
  const [{ questions: listed, community }, { available, descriptions }] = await Promise.all([
    getListedQuestions(),
    getTagDescriptions(),
  ]);
  const questions = rankQuestions(questionsForTopic(listed, tag), community.ratings);
  if (questions.length === 0) notFound();

  const items: QuestionListItem[] = questions.map((q) => ({
    id: q.id,
    difficulty: estimateOf(q),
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
        <>
          <TagDescription tag={tag} initial={descriptions[tag] ?? ""} editable={available} />
          {available && (
            <Suspense fallback={null}>
              <DescriptionHistory tag={tag} />
            </Suspense>
          )}
        </>
      )}
      {!isAutoTag(tag) && (
        <p className="row">
          {/* Opens Practise with this tag ticked, so a session can start from any tag (20.5). */}
          <Link href={`/practice?tag=${encodeURIComponent(tag)}`} className="button">
            Practise these questions
          </Link>
          <Suspense fallback={null}>
            <FollowThisTag tag={tag} />
          </Suspense>
        </p>
      )}
      <QuestionList tag={tag} items={items} />
    </main>
  );
}
