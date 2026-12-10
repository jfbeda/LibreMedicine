"use client";

import { useActionState } from "react";
import { addEmail, type AccountState } from "./actions";

/** For an account made without an email (39.13): add one, so a forgotten password can be reset. */
export function AddEmailForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(addEmail, {});
  if (state.message) {
    return (
      <p role="status" className="notice notice-correct">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="stack narrow">
      <label className="field">
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="field">
        <span>Email again</span>
        <input name="email_again" type="email" autoComplete="off" required />
      </label>
      <label className="field">
        <span>Your password</span>
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {state.error}
        </p>
      )}
      <p>
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Adding…" : "Add email"}
        </button>
      </p>
    </form>
  );
}
