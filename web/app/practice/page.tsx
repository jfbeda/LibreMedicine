import type { Metadata } from "next";
import { Suspense } from "react";
import { getTagCounts } from "@/lib/questions/data";
import { practicePreselect, topicSections } from "@/lib/questions/topics";
import { PracticeForm } from "./PracticeForm";

export const metadata: Metadata = { title: "Practise · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Reads ?tag= (from a tag page's "Practise these questions", task 20.5), so it renders inside Suspense. */
async function FormWithTag({ searchParams }: { searchParams: SearchParams }) {
  const [params, counts] = await Promise.all([searchParams, getTagCounts()]);
  const sections = topicSections(counts);
  const tag = Array.isArray(params.tag) ? params.tag[0] : params.tag;
  return <PracticeForm {...sections} preselect={practicePreselect(tag, counts, sections)} />;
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
