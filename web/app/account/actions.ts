"use server";

import { revalidatePath, updateTag } from "next/cache";
import { suspendedOr } from "@/lib/auth/suspension";
import { redirect } from "next/navigation";
import { deleteAccountError, isDeleteConfirmed } from "@/lib/auth/delete-account";
import { getCurrentUser, isUsernameTaken } from "@/lib/auth/user";
import { USERNAME_TAKEN_MESSAGE, isUsernameTakenError, parseUsername } from "@/lib/auth/username";
import { BANK_TAG } from "@/lib/questions/data";
import { createClient } from "@/lib/supabase/server";

export type AccountState = { error?: string; message?: string };

/** Saves the signed-in user's username (profiles.display_name). */
export async function saveUsername(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  const parsed = parseUsername(String(formData.get("username") ?? ""));
  if (!parsed.ok) return { error: parsed.error };
  if (await isUsernameTaken(parsed.username)) return { error: USERNAME_TAKEN_MESSAGE };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ display_name: parsed.username }).eq("id", user.id);
  if (isUsernameTakenError(error)) return { error: USERNAME_TAKEN_MESSAGE };
  if (error) return { error: suspendedOr(error, "Your username couldn't be saved. Please try again.") };
  revalidatePath("/account");
  return { message: `Saved. You'll be credited as ${parsed.username}.` };
}

/** Turns the "write a question" note every 20 questions on or off (39.3). */
export async function saveWritePrompts(on: boolean): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ write_prompts: on }).eq("id", user.id);
  if (error) {
    console.error("Could not save the write prompt setting:", error.message);
    return { error: "The setting couldn't be saved. Please try again." };
  }
  return { message: on ? "Saved: the note will show." : "Saved: the note won't show." };
}

/**
 * Deletes the signed-in person's own account (28.4) through delete_my_account()
 * (migration 0024), which first changes their question credits to "Anonymous". Then
 * signs out (clearing the login cookies) and shows the goodbye page.
 */
export async function deleteAccount(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  if (!isDeleteConfirmed(String(formData.get("confirm") ?? ""))) {
    return { error: "Type DELETE in the box to confirm." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("Could not delete account:", error.message);
    return { error: deleteAccountError(error) };
  }
  updateTag(BANK_TAG); // their questions now say "Anonymous"
  await supabase.auth.signOut().catch(() => undefined); // the account is gone; just clear the cookies
  redirect("/goodbye");
}
