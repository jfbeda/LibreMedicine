"use client";

import { useActionState } from "react";
import { DELETE_CONFIRMATION } from "@/lib/auth/delete-account";
import { deleteAccount, type AccountState } from "./actions";

/** "Delete my account" (28.4): type DELETE, then the server deletes the account. */
export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(deleteAccount, {});
  return (
    <form action={action} className="stack narrow">
      <label className="field">
        <span>
          Type <strong>{DELETE_CONFIRMATION}</strong> to confirm
        </span>
        <input name="confirm" autoComplete="off" autoCapitalize="characters" spellCheck={false} required />
      </label>
      {state.error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {state.error}
        </p>
      )}
      <p>
        <button type="submit" className="button button-danger" disabled={pending}>
          {pending ? "Deleting…" : "Delete my account for good"}
        </button>
      </p>
    </form>
  );
}
