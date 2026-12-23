"use server";

import { revalidatePath, updateTag } from "next/cache";
import { suspendedOr } from "@/lib/auth/suspension";
import { redirect } from "next/navigation";
import { deleteAccountError, isDeleteConfirmed } from "@/lib/auth/delete-account";
import { getCurrentUser, isUsernameTaken } from "@/lib/auth/user";
import { USERNAME_TAKEN_MESSAGE, isUsernameTakenError, parseUsername } from "@/lib/auth/username";
import { addEmailError, isNoEmailAddress } from "@/lib/auth/no-email";
import { BANK_TAG } from "@/lib/questions/data";
import { ANY_EXAM, parseExamChoice } from "@/lib/questions/details";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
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

/**
 * Adds an email to an account made without one (39.13). Set with the service role key,
 * because Supabase's own email change would also ask the old address, which can't
 * receive mail, to confirm. So the address is typed twice and the password is checked
 * first, in case someone else is using a signed-in device.
 */
export async function addEmail(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  if (!isNoEmailAddress(user.email)) return { error: "Your account already has an email." };
  const email = String(formData.get("email") ?? "").trim();
  const problem = addEmailError(email, String(formData.get("email_again") ?? ""));
  if (problem) return { error: problem };
  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "Enter your password." };

  const admin = createAdminClient();
  const check = createPublicClient();
  if (!admin || !check || !user.email) return { error: "Adding an email isn't available yet. Please contact us." };

  // A separate client with no cookies, so checking the password doesn't touch this session.
  const signedIn = await check.auth.signInWithPassword({ email: user.email, password });
  if (signedIn.error) return { error: "That password isn't right." };
  // "local": end only this check's own session; the default would sign out every device.
  await check.auth.signOut({ scope: "local" });

  const { error } = await admin.auth.admin.updateUserById(user.id, { email, email_confirm: true });
  if (error) {
    if (error.code === "email_exists" || /already/i.test(error.message)) {
      return { error: "That email is already used by another account." };
    }
    console.error("Could not add an email:", error.message);
    return { error: "Your email couldn't be added. Please try again." };
  }
  // The session still names the old address until it's refreshed.
  const supabase = await createClient();
  await supabase.auth.refreshSession();
  revalidatePath("/account");
  return { message: `Added. You can now sign in with ${email}, and reset your password if you forget it.` };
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

/** Saves the exam the Practise page starts on (42.3): an exam code, or "any". */
export async function saveDefaultExam(choice: string): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  const exam = parseExamChoice(choice);
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ default_exam: exam }).eq("id", user.id);
  if (error) {
    console.error("Could not save the default exam:", error.message);
    return { error: "The setting couldn't be saved. Please try again." };
  }
  return {
    message:
      exam === ANY_EXAM
        ? "Saved: the Practise page will start on any exam."
        : `Saved: the Practise page will start on ${exam}.`,
  };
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
