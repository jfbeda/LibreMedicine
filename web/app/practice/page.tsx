import type { Metadata } from "next";
import { Suspense } from "react";
import { compactTagSets } from "@/lib/practice/select";
import { getListedQuestions, getTagCounts } from "@/lib/questions/data";
import { getMyFollows } from "@/lib/questions/follows";
import { practicePreselect, practiceSections } from "@/lib/questions/topics";
import { PracticeForm } from "./PracticeForm";
import { ResumeSession } from "./ResumeSession";

export const metadata: Metadata = { title: "Practise · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Each listed question's tags, compactly, so the form can count matches (23.3). */
async function getTagSets() {
  return compactTagSets((await getListedQuestions()).questions);
}

/**
 * Reads ?tag= (one or more, from a tag page's "Practise these questions" or a shared
 * link, 20.5 and 23.3), ?match=all, and the user's followed tags (20.8, shown first as
 * "Your tags"), so it renders inside Suspense. If the link names tags, only those are
 * ticked; otherwise the followed tags are.
 */
async function FormWithTag({ searchParams }: { searchParams: SearchParams }) {
  const [params, counts, follows, tagSets] = await Promise.all([
    searchParams,
    getTagCounts(),
    getMyFollows(),
    getTagSets(),
  ]);
  const sections = practiceSections(counts, follows.tags);
  const fromUrl = [params.tag ?? []].flat().flatMap((t) => practicePreselect(t, counts)?.tag ?? []);
  const ticked = fromUrl.length > 0 ? fromUrl : sections.yourTags.map((t) => t.tag);
  const match = params.match === "all" ? "all" : "any";
  return <PracticeForm {...sections} ticked={ticked} initialMatch={match} tagSets={tagSets} />;
}

export default async function PracticePage({ searchParams }: { searchParams: SearchParams }) {
  const [counts, tagSets] = await Promise.all([getTagCounts(), getTagSets()]);
  const sections = practiceSections(counts, []);
  return (
    <main className="container">
      <h1>Practise</h1>
      <ResumeSession />
      <Suspense fallback={<PracticeForm {...sections} tagSets={tagSets} />}>
        <FormWithTag searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
