import type { Metadata } from "next";
import { getTagCounts } from "@/lib/questions/data";
import { topicSections } from "@/lib/questions/topics";
import { PracticeForm } from "./PracticeForm";

export const metadata: Metadata = { title: "Practise · LibreMedicine" };

export default async function PracticePage() {
  const { specialties, topTags } = topicSections(await getTagCounts());
  return (
    <main className="container">
      <h1>Practise</h1>
      <PracticeForm specialties={specialties} topTags={topTags} />
    </main>
  );
}
