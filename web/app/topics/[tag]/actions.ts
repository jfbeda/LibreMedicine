"use server";

import { updateTag } from "next/cache";
import { suspendedOr } from "@/lib/auth/suspension";
import { getCurrentUser } from "@/lib/auth/user";
import { BANK_TAG } from "@/lib/questions/data";
import { isAutoTag, TAG_PATTERN, tagDescriptionProblems } from "@/lib/questions/tags";
import { createClient } from "@/lib/supabase/server";

export type DescriptionResult = { ok: true; description: string } | { ok: false; error: string };

/** Anyone signed in writes or improves a tag's description (task 20.7). Every version is kept. */
export async function saveTagDescription(tag: string, text: string): Promise<DescriptionResult> {
  if (!(await getCurrentUser())) return { ok: false, error: "Please log in again to edit the description." };
  if (!TAG_PATTERN.test(tag) || isAutoTag(tag)) return { ok: false, error: "This tag can't have a description." };
  const problems = tagDescriptionProblems(text);
  if (problems.length) return { ok: false, error: problems[0] };

  const supabase = await createClient();
  const description = text.trim();
  const { error } = await supabase.rpc("save_tag_description", { p_tag: tag, p_description: description });
  if (error) {
    console.error("Could not save tag description:", error.message);
    return {
      ok: false,
      error: /Too many saves/.test(error.message)
        ? error.message
        : suspendedOr(error, "The description couldn't be saved right now."),
    };
  }
  updateTag(BANK_TAG);
  return { ok: true, description };
}
