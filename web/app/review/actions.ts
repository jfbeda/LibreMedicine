"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, getMyRole, isReviewerRole } from "@/lib/auth/user";
import { getGitHubConfig, openQuestionChangePullRequest } from "@/lib/github/pull-request";
import { markReviewedInFile } from "@/lib/github/question-file";
import { getQuestion } from "@/lib/questions/data";
import type { Question } from "@/lib/questions/types";
import { parseDecision, todayInLondon } from "@/lib/review/decision";
import { openPullRequestForSubmission } from "@/lib/submissions/publish";
import type { Database, Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type ReviewResult = { ok: true; message: string; url?: string } | { ok: false; error: string };

/** Every review action starts here: signed in and a reviewer or admin. */
async function requireReviewer(): Promise<{ id: string } | null> {
  const user = await getCurrentUser();
  if (!user || !isReviewerRole(await getMyRole())) return null;
  return user;
}

const NOT_ALLOWED: ReviewResult = { ok: false, error: "Only reviewers can do this." };

/** Accept, request changes on, or reject a submitted question. Accepting opens a pull request. */
export async function decideSubmission(
  submissionId: string,
  input: { decision: string; comment: string; clinicallyChecked: boolean },
): Promise<ReviewResult> {
  const reviewer = await requireReviewer();
  if (!reviewer) return NOT_ALLOWED;

  const parsed = parseDecision(input);
  if (!parsed.ok) return parsed;

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("submissions")
    .select("id, author_id, content, status")
    .eq("id", submissionId)
    .maybeSingle();
  if (!current) return { ok: false, error: "That submission couldn't be found." };
  if (current.status !== "pending") return { ok: false, error: "This submission has already been decided." };
  if (current.author_id === reviewer.id) return { ok: false, error: "You can't review your own question." };
  if (parsed.clinicallyChecked && (current.content as unknown as Question).references.length === 0) {
    return { ok: false, error: "A question without a reference can't be marked clinically reviewed." };
  }

  const update: Database["public"]["Tables"]["submissions"]["Update"] = {
    status: parsed.decision === "accept" ? "accepted" : parsed.decision === "reject" ? "rejected" : "changes_requested",
    reviewer_comment: parsed.comment,
    reviewed_by: reviewer.id,
  };
  if (parsed.clinicallyChecked) {
    update.content = {
      ...(current.content as unknown as Question),
      status: "reviewed",
      last_reviewed: todayInLondon(),
    } as unknown as Json;
  }

  const { error } = await supabase.from("submissions").update(update).eq("id", submissionId);
  if (error) {
    console.error("Could not save decision:", error.message);
    return { ok: false, error: "The decision couldn't be saved. Please try again." };
  }
  revalidatePath("/review");

  if (parsed.decision !== "accept") {
    return {
      ok: true,
      message:
        parsed.decision === "reject"
          ? "Rejected. The author can see your comment."
          : "Sent back to the author for changes.",
    };
  }
  const pr = await openPullRequestForSubmission(submissionId);
  return pr.ok
    ? { ok: true, message: "Accepted, and a pull request was opened.", url: pr.url }
    : { ok: true, message: `Accepted. ${pr.error}` };
}

/** Opens the pull request for an accepted submission (e.g. after GitHub was connected). */
export async function publishSubmission(submissionId: string): Promise<ReviewResult> {
  if (!(await requireReviewer())) return NOT_ALLOWED;
  const pr = await openPullRequestForSubmission(submissionId);
  revalidatePath("/review");
  return pr.ok ? { ok: true, message: "Pull request opened.", url: pr.url } : { ok: false, error: pr.error };
}

/** Resolves or dismisses an error report, with a note. */
export async function resolveReport(reportId: string, input: { outcome: string; note: string }): Promise<ReviewResult> {
  const reviewer = await requireReviewer();
  if (!reviewer) return NOT_ALLOWED;
  if (input.outcome !== "resolved" && input.outcome !== "dismissed") return { ok: false, error: "Choose an outcome." };
  const note = input.note.trim();
  if (note.length < 3) return { ok: false, error: "Add a short note on what you did." };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("reports")
    .update(
      { status: input.outcome, resolution_note: note.slice(0, 4000), resolved_by: reviewer.id },
      { count: "exact" },
    )
    .eq("id", reportId)
    .eq("status", "open");
  if (error || !count) return { ok: false, error: "The report couldn't be updated. It may already be closed." };
  revalidatePath("/review");
  return { ok: true, message: input.outcome === "resolved" ? "Marked as resolved." : "Dismissed." };
}

/** Opens a pull request marking a bank question as clinically reviewed today. */
export async function markQuestionReviewed(questionId: string): Promise<ReviewResult> {
  if (!(await requireReviewer())) return NOT_ALLOWED;
  const question = await getQuestion(questionId);
  if (!question) return { ok: false, error: "That question isn't in the bank." };
  if (question.references.length === 0) {
    return { ok: false, error: "This question has no reference yet. Add one before marking it reviewed." };
  }

  const config = getGitHubConfig();
  if (!config) return { ok: false, error: "GitHub isn't connected yet (see docs/SETUP-github.md)." };

  const date = todayInLondon();
  try {
    const pr = await openQuestionChangePullRequest(config, {
      questionId: question.id,
      branchSuffix: `reviewed-${date}`,
      change: (text) => markReviewedInFile(text, date),
      title: `Mark ${question.id} as clinically reviewed`,
      body: `Sets \`status: reviewed\` and \`last_reviewed: ${date}\` after clinical review in the review queue.`,
    });
    return { ok: true, message: "Pull request opened. Merge it to publish the review.", url: pr.url };
  } catch (e) {
    console.error("Could not open review pull request:", e);
    return { ok: false, error: "GitHub refused the pull request. It may already exist, or the token may lack access." };
  }
}
