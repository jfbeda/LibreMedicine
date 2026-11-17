import { createClient } from "@/lib/supabase/server";

export type Report = {
  id: string;
  question_id: string;
  reason: string;
  details: string;
  source: string | null;
  created_at: string;
};

/** Open error reports, oldest first (admins only, by RLS). Reads the session: use inside Suspense. */
export async function getOpenReports(): Promise<Report[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reports")
    .select("id, question_id, reason, details, source, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: true });
  return (data ?? []) as Report[];
}
