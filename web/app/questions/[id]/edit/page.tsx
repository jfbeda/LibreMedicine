import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SubmitForm } from "@/app/submit/SubmitForm";
import { getMyDisplayName } from "@/lib/auth/user";
import {
  getBaseVersion,
  getDetailChoices,
  getQuestion,
  getTagCounts,
  getTagDescriptions,
  getTagSynonyms,
} from "@/lib/questions/data";
import { questionToInput } from "@/lib/submissions/build";

export const metadata: Metadata = { title: "Edit question · LibreMedicine" };

type Params = Promise<{ id: string }>;

async function Editor({ params }: { params: Params }) {
  const { id } = await params;
  const [question, baseVersion, counts, username, synonyms, { descriptions }, details] = await Promise.all([
    getQuestion(id),
    getBaseVersion(id),
    getTagCounts(),
    getMyDisplayName(),
    getTagSynonyms(),
    getTagDescriptions(),
    getDetailChoices(),
  ]);
  if (!question) {
    return (
      <p>
        That question couldn&apos;t be found. <Link href="/practice">Back to practising</Link>
      </p>
    );
  }
  return (
    <>
      <p className="small">
        <Link href={`/questions/${id}`}>← Back to the question</Link> ·{" "}
        <Link href={`/questions/${id}/history`}>History</Link>
      </p>
      <p className="muted reading">
        Anyone signed in can improve a question. Your changes go live straight away and are kept in the history, so they
        can be undone if needed.
      </p>
      <SubmitForm
        tagCounts={counts}
        tagSynonyms={synonyms}
        tagDescriptions={descriptions}
        initial={questionToInput(question)}
        editQuestionId={id}
        baseVersion={baseVersion}
        username={username}
        detailChoices={details}
      />
    </>
  );
}

export default function EditQuestionPage({ params }: { params: Params }) {
  return (
    <main className="container wide">
      <h1>Edit question</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Editor params={params} />
      </Suspense>
    </main>
  );
}
