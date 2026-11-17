"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/user";
import { parseUsername } from "@/lib/auth/username";
import { createClient } from "@/lib/supabase/server";

export type AccountState = { error?: string; message?: string };

/** Saves the signed-in user's username (profiles.display_name). */
export async function saveUsername(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  const parsed = parseUsername(String(formData.get("username") ?? ""));
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ display_name: parsed.username }).eq("id", user.id);
  if (error) return { error: "Your username couldn't be saved. Please try again." };
  revalidatePath("/account");
  return { message: `Saved. You'll be credited as ${parsed.username}.` };
}
