import { getCurrentUser } from "@/lib/auth/user";
import type { Question } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";

export type SubmissionStatus = "pending" | "changes_requested" | "accepted" | "rejected";

export type Submission = {
  id: string;
  question_id: string;
  content: Question;
  status: SubmissionStatus;
  reviewer_comment: string | null;
  pull_request_url: string | null;
  created_at: string;
  updated_at: string;
};

const COLUMNS = "id, question_id, content, status, reviewer_comment, pull_request_url, created_at, updated_at";

export type MySubmissions =
  { ok: true; submissions: Submission[] } | { ok: false; reason: "logged-out" | "unavailable" };

/**
 * The signed-in user's own submissions, newest first. Filters by author explicitly,
 * because reviewers can read everyone's. Reads the session: use inside Suspense.
 */
export async function getMySubmissions(): Promise<MySubmissions> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "logged-out" };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("submissions")
      .select(COLUMNS)
      .eq("author_id", user.id)
      .order("created_at", { ascending: false });
    if (error) return { ok: false, reason: "unavailable" };
    return { ok: true, submissions: (data ?? []) as Submission[] };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

/** One of the user's own submissions, or null. */
export async function getMySubmission(id: string): Promise<Submission | null> {
  const user = await getCurrentUser();
  if (!user || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("submissions")
    .select(COLUMNS)
    .eq("id", id)
    .eq("author_id", user.id)
    .maybeSingle();
  return (data as Submission | null) ?? null;
}

/** Shared answer totals for some questions (from question_stats(), no personal data). */
export async function getAnswerStats(): Promise<Map<string, { people: number; correct: number }>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("question_stats");
    if (error || !data) return new Map();
    return new Map(
      (data as { question_id: string; people: number; correct: number }[]).map((r) => [
        r.question_id,
        { people: r.people, correct: r.correct },
      ]),
    );
  } catch {
    return new Map();
  }
}
