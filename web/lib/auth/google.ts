/**
 * "Continue with Google" is off unless NEXT_PUBLIC_GOOGLE_LOGIN is "true" (task 21.4).
 * The owner chose email and password only for now; Google isn't set up in Supabase,
 * so the button would fail. Off when unset, like the other optional settings. To
 * switch it on: step 4 of docs/SETUP-supabase.md, then set the setting to true.
 */
export function googleLoginEnabled(value: string | undefined = process.env.NEXT_PUBLIC_GOOGLE_LOGIN): boolean {
  return value?.trim().toLowerCase() === "true";
}
