"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type AuthFormState, requestPasswordReset } from "../login/actions";

const initialState: AuthFormState = {};

export function ForgotPasswordForm() {
  const [state, action, sending] = useActionState(requestPasswordReset, initialState);
  return (
    <div className="stack">
      {state.error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="notice notice-info">
          {state.message}
        </p>
      )}
      <form className="stack" action={action}>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <p>
          <button type="submit" className="button" disabled={sending}>
            {sending ? "Sending…" : "Email me a link"}
          </button>
        </p>
      </form>
      <p className="small">
        Remembered it? <Link href="/login">Sign in</Link>
      </p>
    </div>
  );
}
