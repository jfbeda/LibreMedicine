import type { Metadata } from "next";
import Link from "next/link";
import { TOPICS } from "@/lib/questions/topics";
import { SubmitForm } from "./SubmitForm";

export const metadata: Metadata = { title: "Write a question · LibreMedicine" };

export default function SubmitPage() {
  return (
    <main className="container wide">
      <h1>Write a question</h1>
      <div className="reading">
        <p className="muted">
          Write a single-best-answer question in your own words. A reviewer checks every question before it&apos;s
          marked reviewed.
        </p>
        <details className="tips">
          <summary>Tips for a good question</summary>
          <ul>
            <li>Base it on a realistic patient, with the details needed to answer and no more.</li>
            <li>Make one option clearly best; make the others plausible but wrong.</li>
            <li>Explain why the answer is right and why each other option is wrong.</li>
            <li>Cite a source anyone can check, such as a national guideline.</li>
            <li>Never copy or reword questions from paid banks, textbooks or past papers.</li>
          </ul>
        </details>
      </div>
      <SubmitForm topics={TOPICS} />
      <p className="small muted">
        Questions are released under CC BY-SA 4.0. See <Link href="/licences">Licences</Link>.
      </p>
    </main>
  );
}
