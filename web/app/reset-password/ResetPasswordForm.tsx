"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { START_PATH } from "@/lib/auth/routes";
import { type PasswordState, setNewPassword } from "./actions";

const initialState: PasswordState = {};

export function ResetPasswordForm() {
  const [state, action, saving] = useActionState(setNewPassword, initialState);

  if (state.done) {
    return (
      <div className="stack">
        <p role="status" className="notice notice-info">
          Your password has been changed. Use it next time you sign in.
        </p>
        <p>
          <Link href={START_PATH} className="button">
            Start questions
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="stack">
      {state.error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {state.error}
        </p>
      )}
      <form className="stack" action={action}>
        <label className="field">
          <span>New password</span>
          <input name="password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
        </label>
        <label className="field">
          <span>Type it again</span>
          <input name="repeat" type="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required />
        </label>
        <p>
          <button type="submit" className="button" disabled={saving}>
            {saving ? "Saving…" : "Save new password"}
          </button>
        </p>
      </form>
    </div>
  );
}
