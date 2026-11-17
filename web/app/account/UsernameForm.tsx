"use client";

import { useActionState } from "react";
import { saveUsername, type AccountState } from "./actions";

export function UsernameForm({ current }: { current: string | null }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(saveUsername, {});
  return (
    <form action={action} className="stack narrow">
      <label className="field">
        <span>Username</span>
        <input name="username" defaultValue={current ?? ""} minLength={2} maxLength={40} required />
      </label>
      <p className="muted small">
        Shown on questions you choose to be credited for, and in edit histories. You can still post anonymously.
      </p>
      {state.error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="notice notice-correct">
          {state.message}
        </p>
      )}
      <p>
        <button type="submit" className="button" disabled={pending}>
          {pending ? "Saving…" : "Save username"}
        </button>
      </p>
    </form>
  );
}
