"use server";

import { revalidatePath } from "next/cache";
import { getMyRole } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";

export type DoneResult = { ok: true } | { ok: false; error: string };

/** Admins tick feedback off as done (or not). The database also allows this for admins only. */
export async function setFeedbackDone(id: number, done: boolean): Promise<DoneResult> {
  if ((await getMyRole()) !== "admin") return { ok: false, error: "Only admins can do this." };
  if (!Number.isSafeInteger(id) || id < 1) return { ok: false, error: "Unknown feedback." };
  const supabase = await createClient();
  const { error, count } = await supabase.from("feedback").update({ done }, { count: "exact" }).eq("id", id);
  if (error || !count) {
    console.error("Could not update feedback:", error?.message);
    return { ok: false, error: "That couldn't be saved. Please try again." };
  }
  revalidatePath("/admin/feedback");
  return { ok: true };
}
