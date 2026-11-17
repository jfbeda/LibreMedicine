import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getQuestion } from "@/lib/questions/data";
import { isReviewed } from "@/lib/questions/types";
import { todayInLondon } from "@/lib/review/decision";
import { isReviewDue } from "@/lib/review/rereview";
import { QuestionReviewView } from "../../QuestionReviewView";
import { MarkReviewedButton } from "../../ReviewControls";
import { ReviewerOnly } from "../../ReviewerOnly";

export const metadata: Metadata = { title: "Clinical review · LibreMedicine" };

type Params = Promise<{ id: string }>;

async function BankQuestionReview({ params }: { params: Params }) {
  const { id } = await params;
  const question = await getQuestion(id);
  if (!question) return <p>That question isn&apos;t in the bank.</p>;
  return (
    <div className="stack">
      <QuestionReviewView question={question} />
      <div className="reading stack">
        {isReviewed(question) && !isReviewDue(question.last_reviewed, todayInLondon()) ? (
          <p className="notice">Already reviewed on {question.last_reviewed}.</p>
        ) : question.references.length === 0 ? (
          <p className="notice">This question needs a reference before it can be marked reviewed.</p>
        ) : (
          <>
            <p className="small">
              Marking it reviewed opens a pull request that sets <code>status: reviewed</code> and today&apos;s date. It
              takes effect when the pull request is merged.
            </p>
            <MarkReviewedButton questionId={question.id} />
          </>
        )}
        <p className="small">
          To change the question itself, edit <code>questions/{question.id}.md</code> in a pull request.
        </p>
      </div>
    </div>
  );
}

export default function ReviewBankQuestionPage({ params }: { params: Params }) {
  return (
    <main className="container wide stack">
      <p className="small">
        <Link href="/review">← Review queue</Link>
      </p>
      <h1>Clinical review</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <ReviewerOnly>
          <BankQuestionReview params={params} />
        </ReviewerOnly>
      </Suspense>
    </main>
  );
}
