"use client";

import { signOut } from "@/app/login/actions";
import { clearSavedSession } from "@/lib/practice/saved-session-store";

/** Signs out, first forgetting any practice session saved in this browser (26.4). */
export function SignOutButton() {
  return (
    <form action={signOut} onSubmit={clearSavedSession}>
      <button type="submit" className="button button-secondary">
        Sign out
      </button>
    </form>
  );
}
