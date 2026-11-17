import { createClient } from "@/lib/supabase/server";
import type { Submission } from "@/lib/submissions/data";

export type Report = {
  id: string;
  question_id: string;
  reason: string;
  details: string;
  source: string | null;
  status: "open" | "resolved" | "dismissed";
  created_at: string;
};

const SUBMISSION_COLUMNS =
  "id, question_id, content, status, reviewer_comment, pull_request_url, created_at, updated_at";

/** Submissions waiting for review, oldest first (reviewers only, by RLS). */
export async function getPendingSubmissions(): Promise<Submission[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("submissions")
    .select(SUBMISSION_COLUMNS)
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  return (data ?? []) as Submission[];
}

/** Accepted submissions whose pull request hasn't been opened yet (e.g. GitHub wasn't connected). */
export async function getUnpublishedSubmissions(): Promise<Submission[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("submissions")
    .select(SUBMISSION_COLUMNS)
    .eq("status", "accepted")
    .is("pull_request_url", null)
    .order("updated_at", { ascending: true });
  return (data ?? []) as Submission[];
}

export async function getSubmission(id: string): Promise<Submission | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("submissions").select(SUBMISSION_COLUMNS).eq("id", id).maybeSingle();
  return (data as Submission | null) ?? null;
}

/** Open error reports, oldest first (reviewers only, by RLS). */
export async function getOpenReports(): Promise<Report[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reports")
    .select("id, question_id, reason, details, source, status, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: true });
  return (data ?? []) as Report[];
}
