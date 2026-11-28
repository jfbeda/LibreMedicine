import type { Metadata } from "next";
import { Suspense } from "react";
import { getTagCounts } from "@/lib/questions/data";
import { getMyFollows } from "@/lib/questions/follows";
import { practicePreselect, practiceSections, topicSections } from "@/lib/questions/topics";
import { PracticeForm } from "./PracticeForm";

export const metadata: Metadata = { title: "Practise · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Reads ?tag= (from a tag page's "Practise these questions", 20.5) and the user's
 * followed tags (20.8, shown first as "Your tags"), so it renders inside Suspense.
 */
async function FormWithTag({ searchParams }: { searchParams: SearchParams }) {
  const [params, counts, follows] = await Promise.all([searchParams, getTagCounts(), getMyFollows()]);
  const sections = practiceSections(counts, follows.tags);
  const tag = Array.isArray(params.tag) ? params.tag[0] : params.tag;
  // A followed tag is already ticked under "Your tags".
  const preselect = tag && follows.tags.includes(tag) ? null : practicePreselect(tag, counts, sections);
  return <PracticeForm {...sections} preselect={preselect} />;
}

export default async function PracticePage({ searchParams }: { searchParams: SearchParams }) {
  const sections = topicSections(await getTagCounts());
  return (
    <main className="container">
      <h1>Practise</h1>
      <Suspense fallback={<PracticeForm {...sections} />}>
        <FormWithTag searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
