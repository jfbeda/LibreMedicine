"use server";

import { getCurrentUser } from "@/lib/auth/user";
import { isSuspendedError, SUSPENDED_MESSAGE } from "@/lib/auth/suspension";
import { parseFeedback } from "@/lib/feedback/feedback";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type FeedbackState = { errors?: string[]; sent?: boolean };

/** Postgres/PostgREST codes for "that function doesn't exist" (before migration 0023 runs). */
const NO_SUCH_FUNCTION = new Set(["42883", "PGRST202"]);

/**
 * Sends feedback through submit_feedback() (migration 0023), which applies the same
 * rules and the hourly limits. Works signed in or not. The text is only stored, never
 * shown back as HTML.
 */
export async function sendFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  // A field people can't see: bots fill it in, so pretend it worked and store nothing.
  if (String(formData.get("website") ?? "").trim()) return { sent: true };
  if (!isSupabaseConfigured()) return { errors: ["Feedback can't be sent right now. Please try again later."] };

  const user = await getCurrentUser();
  const parsed = parseFeedback(
    { kind: formData.get("kind"), message: formData.get("message"), replyEmail: formData.get("replyEmail") },
    Boolean(user),
  );
  if (!parsed.ok) return { errors: parsed.errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_feedback", {
    p_kind: parsed.feedback.kind,
    p_message: parsed.feedback.message,
    p_reply_email: parsed.feedback.replyEmail,
  });
  if (error) {
    if (error.message.startsWith("Too much feedback")) return { errors: [error.message] };
    if (isSuspendedError(error)) return { errors: [SUSPENDED_MESSAGE] };
    if (!NO_SUCH_FUNCTION.has(error.code ?? "")) console.error("Could not save feedback:", error.message);
    return { errors: ["Your feedback couldn't be sent right now. Please try again later."] };
  }
  return { sent: true };
}
