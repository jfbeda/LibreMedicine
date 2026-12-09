"use server";

import { friendlyAuthError } from "@/lib/auth/errors";
import { newPasswordError } from "@/lib/auth/password";
import { getCurrentUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";

export type PasswordState = { error?: string; done?: boolean };

/**
 * Sets a new password for the signed-in person (37.1). They reach this page
 * signed in, either from the reset email's link or from their account page.
 */
export async function setNewPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const user = await getCurrentUser();
  if (!user) return { error: "You've been signed out. Use \"Forgot your password?\" on the sign-in page to get a new link." };
  const password = String(formData.get("password") ?? "");
  const problem = newPasswordError(password, String(formData.get("repeat") ?? ""));
  if (problem) return { error: problem };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error?.code === "same_password") return { error: "That's your current password. Choose a different one." };
  if (error) return { error: friendlyAuthError(error) };
  return { done: true };
}
