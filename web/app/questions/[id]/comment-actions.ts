"use server";

import { suspendedOr } from "@/lib/auth/suspension";
import { getCurrentUser } from "@/lib/auth/user";
import { commentErrorMessage, parseComment, toQuestionComment, type QuestionComment } from "@/lib/comments/comments";
import { getQuestion } from "@/lib/questions/data";
import { createClient } from "@/lib/supabase/server";

/** An empty error means "no comments board here" (before the migration has run). */
export type CommentsResult = { ok: true; comments: QuestionComment[] } | { ok: false; error: string };
export type CommentChange = { ok: true } | { ok: false; error: string };

/** A question's comments, oldest first (37.3). Signed-in people only. */
export async function getComments(questionId: string): Promise<CommentsResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to see comments." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("question_comments_for", { p_question_id: questionId });
  // Before migration 0029 runs the function doesn't exist: no board, rather than an error on every question.
  if (error?.code === "PGRST202") return { ok: false, error: "" };
  if (error) {
    console.error("Could not load comments:", error.message);
    return { ok: false, error: "The comments couldn't be loaded. Please try again." };
  }
  return { ok: true, comments: (data ?? []).map(toQuestionComment) };
}

/** Adds a comment as the signed-in person. */
export async function addComment(questionId: string, text: string): Promise<CommentChange> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const parsed = parseComment(text);
  if (!parsed.ok) return parsed;
  // Not checked by the database: questions kept only as files have no row there.
  if (!(await getQuestion(questionId))) return { ok: false, error: "That question no longer exists." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_question_comment", { p_question_id: questionId, p_body: parsed.body });
  if (error) {
    console.error("Could not add comment:", error.message);
    return { ok: false, error: suspendedOr(error, commentErrorMessage(error, "Your comment couldn't be posted. Please try again.")) };
  }
  return { ok: true };
}

/** Deletes a comment: your own, or anyone's for reviewers and admins (the database checks). */
export async function deleteComment(commentId: number): Promise<CommentChange> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_question_comment", { p_id: commentId });
  if (error) {
    console.error("Could not delete comment:", error.message);
    return { ok: false, error: commentErrorMessage(error, "The comment couldn't be deleted. Please try again.") };
  }
  return { ok: true };
}
