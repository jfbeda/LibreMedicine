import type { Metadata } from "next";
import { getAllQuestions } from "@/lib/questions/data";
import { topicSummaries } from "@/lib/questions/topics";
import { PracticeForm } from "./PracticeForm";

export const metadata: Metadata = { title: "Practise · LibreMedicine" };

export default async function PracticePage() {
  const topics = topicSummaries(await getAllQuestions());
  return (
    <main className="container">
      <h1>Practise</h1>
      <PracticeForm topics={topics} />
    </main>
  );
}
