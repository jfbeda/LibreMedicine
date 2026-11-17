import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSubmission } from "@/lib/review/data";
import { QuestionReviewView } from "../QuestionReviewView";
import { DecisionForm } from "../ReviewControls";
import { ReviewerOnly } from "../ReviewerOnly";

export const metadata: Metadata = { title: "Review a question · LibreMedicine" };

type Params = Promise<{ id: string }>;

async function SubmissionReview({ params }: { params: Params }) {
  const { id } = await params;
  const submission = await getSubmission(id);
  if (!submission) return <p>That submission couldn&apos;t be found.</p>;
  return (
    <div className="stack">
      <QuestionReviewView question={submission.content} />
      {submission.status === "pending" ? (
        <div className="reading">
          <DecisionForm submissionId={submission.id} />
        </div>
      ) : (
        <p className="notice">This submission has already been decided ({submission.status.replace("_", " ")}).</p>
      )}
    </div>
  );
}

export default function ReviewSubmissionPage({ params }: { params: Params }) {
  return (
    <main className="container wide stack">
      <p className="small">
        <Link href="/review">← Review queue</Link>
      </p>
      <h1>Review a written question</h1>
      <p className="muted small reading">
        Check it against <code>docs/clinical-review-checklist.md</code>: one clearly best answer, plausible distractors,
        a correct explanation, real references and no copied wording.
      </p>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <ReviewerOnly>
          <SubmissionReview params={params} />
        </ReviewerOnly>
      </Suspense>
    </main>
  );
}
