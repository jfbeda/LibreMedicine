import type { Metadata } from "next";
import { Suspense } from "react";
import { compactTagSets } from "@/lib/practice/select";
import { getMyDefaultExam } from "@/lib/auth/user";
import { DEFAULT_PRACTICE_EXAM, parseExamChoice, practiceExams } from "@/lib/questions/details";
import { getDetailChoices, getListedQuestions, getTagCounts } from "@/lib/questions/data";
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
 * link, 20.5 and 23.3), ?match=all and ?filter= (48.1), so it renders inside Suspense.
 */
async function FormWithTag({ searchParams, exams }: { searchParams: SearchParams; exams: string[] }) {
  const [params, counts, tagSets, savedExam] = await Promise.all([
    searchParams,
    getTagCounts(),
    getTagSets(),
    getMyDefaultExam(),
  ]);
  const sections = practiceSections(counts);
  const ticked = [params.tag ?? []].flat().flatMap((t) => practicePreselect(t, counts)?.tag ?? []);
  const match = params.match === "all" ? "all" : "any";
  const filter = [params.filter].flat()[0];
  return (
    <PracticeForm
      {...sections}
      ticked={ticked}
      initialMatch={match}
      initialFilter={typeof filter === "string" ? filter : undefined}
      tagSets={tagSets}
      exams={exams}
      defaultExam={savedExam?.exam ? parseExamChoice(savedExam.exam) : DEFAULT_PRACTICE_EXAM}
    />
  );
}

export default async function PracticePage({ searchParams }: { searchParams: SearchParams }) {
  const [counts, tagSets, details] = await Promise.all([getTagCounts(), getTagSets(), getDetailChoices()]);
  const sections = practiceSections(counts);
  const exams = practiceExams(details);
  return (
    <main className="container">
      <h1>Practise</h1>
      <ResumeSession />
      <Suspense fallback={<PracticeForm {...sections} tagSets={tagSets} exams={exams} />}>
        <FormWithTag searchParams={searchParams} exams={exams} />
      </Suspense>
    </main>
  );
}
