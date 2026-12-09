import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UsernamePrompt } from "@/components/UsernamePrompt";
import { getMyDisplayName } from "@/lib/auth/user";
import { getDetailChoices, getTagCounts, getTagDescriptions, getTagSynonyms } from "@/lib/questions/data";
import { SubmitForm } from "./SubmitForm";

export const metadata: Metadata = { title: "Write a question · LibreMedicine" };

/** Reads the writer's username (for "Credit my username"), so it renders inside Suspense. */
async function FormWithUsername() {
  const [username, counts, synonyms, { descriptions }, details] = await Promise.all([
    getMyDisplayName(),
    getTagCounts(),
    getTagSynonyms(),
    getTagDescriptions(),
    getDetailChoices(),
  ]);
  return (
    <>
      <div className="reading">
        <UsernamePrompt username={username} />
      </div>
      <SubmitForm
        tagCounts={counts}
        tagSynonyms={synonyms}
        tagDescriptions={descriptions}
        username={username}
        detailChoices={details}
      />
    </>
  );
}

export default function SubmitPage() {
  return (
    <main className="container wide">
      <h1>Write a question</h1>
      <div className="reading">
        <p className="muted">
          Write a single-best-answer question in your own words. It goes straight into the bank, and anyone can improve
          it later.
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
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <FormWithUsername />
      </Suspense>
      <p className="small muted">
        Questions are released under CC BY-SA 4.0. See <Link href="/licences">Licences</Link>.
      </p>
    </main>
  );
}
