import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SubmitForm } from "@/app/submit/SubmitForm";
import { TOPICS } from "@/lib/questions/topics";
import { questionToInput } from "@/lib/submissions/build";
import { getMySubmission } from "@/lib/submissions/data";

export const metadata: Metadata = { title: "Edit question · LibreMedicine" };

type Params = Promise<{ id: string }>;

async function EditForm({ params }: { params: Params }) {
  const { id } = await params;
  const submission = await getMySubmission(id);
  if (!submission) {
    return (
      <p>
        That question couldn&apos;t be found. <Link href="/my-questions">Back to My questions</Link>
      </p>
    );
  }
  if (submission.status !== "pending" && submission.status !== "changes_requested") {
    return (
      <p>
        This question has already been reviewed and can no longer be edited.{" "}
        <Link href="/my-questions">Back to My questions</Link>
      </p>
    );
  }
  return (
    <>
      {submission.reviewer_comment && (
        <blockquote className="reviewer-comment reading">
          <strong>Reviewer&apos;s comment:</strong> {submission.reviewer_comment}
        </blockquote>
      )}
      <p className="muted reading">Saving your changes sends the question back to the review queue.</p>
      <SubmitForm topics={TOPICS} initial={questionToInput(submission.content)} submissionId={submission.id} />
    </>
  );
}

export default function EditQuestionPage({ params }: { params: Params }) {
  return (
    <main className="container wide">
      <p className="small">
        <Link href="/my-questions">← My questions</Link>
      </p>
      <h1>Edit question</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <EditForm params={params} />
      </Suspense>
    </main>
  );
}
