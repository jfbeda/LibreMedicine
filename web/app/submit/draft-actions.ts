"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/user";
import type { SubmissionInput } from "@/lib/submissions/build";
import { draftContent, isEmptyDraft, parseDraftId } from "@/lib/submissions/drafts";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type SaveDraftResult = { ok: true; draftId: string; savedAt: string } | { ok: false; problem: string };

const NOT_READY = "Drafts can't be saved yet: the site's database needs an update. Please try again later.";

/**
 * Saves the form as a draft (41.7): a new one, or over `draftId` if it's still there.
 * Row level security keeps each draft to its writer, so another person's id simply
 * matches nothing and a new draft is made instead.
 */
export async function saveDraft(sent: SubmissionInput, draftId: string | null): Promise<SaveDraftResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, problem: "Please log in again to save a draft." };
  const content = draftContent(sent);
  if (isEmptyDraft(content)) return { ok: false, problem: "There's nothing to save yet." };

  const supabase = await createClient();
  const id = parseDraftId(draftId);
  if (id) {
    const { data, error } = await supabase
      .from("question_drafts")
      .update({ content: content as unknown as Json })
      .eq("id", id)
      .select("id, updated_at")
      .maybeSingle();
    if (error) return failed(error.message);
    if (data) {
      revalidatePath("/my-questions");
      return { ok: true, draftId: data.id, savedAt: data.updated_at };
    }
    // Deleted meanwhile (say, from another tab): save it as a new draft instead.
  }
  const { data, error } = await supabase
    .from("question_drafts")
    .insert({ content: content as unknown as Json })
    .select("id, updated_at")
    .single();
  if (error || !data) return failed(error?.message ?? "");
  revalidatePath("/my-questions");
  return { ok: true, draftId: data.id, savedAt: data.updated_at };
}

function failed(message: string): SaveDraftResult {
  if (/up to 50 drafts/.test(message)) return { ok: false, problem: message };
  if (/question_drafts/.test(message) && /does not exist|schema cache/.test(message)) return { ok: false, problem: NOT_READY };
  console.error("Could not save draft:", message);
  return { ok: false, problem: "Your draft couldn't be saved right now. Please try again." };
}

/** Deletes one of the caller's drafts (others' ids match nothing, by RLS). */
export async function deleteDraft(draftId: string): Promise<{ ok: boolean }> {
  const id = parseDraftId(draftId);
  if (!id || !(await getCurrentUser())) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("question_drafts").delete().eq("id", id);
  if (error) {
    console.error("Could not delete draft:", error.message);
    return { ok: false };
  }
  revalidatePath("/my-questions");
  return { ok: true };
}
