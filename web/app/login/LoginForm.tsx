"use client";

import { useActionState } from "react";
import { type AuthFormState, signIn, signInWithGoogle, signUp } from "./actions";

const initialState: AuthFormState = {};

export function LoginForm({
  next,
  initialError,
  google = false,
}: {
  next: string;
  initialError?: string;
  /** Show "Continue with Google" (only when NEXT_PUBLIC_GOOGLE_LOGIN is true, task 21.4). */
  google?: boolean;
}) {
  const [signInState, signInAction, signingIn] = useActionState(signIn, initialState);
  const [signUpState, signUpAction, signingUp] = useActionState(signUp, initialState);
  const busy = signingIn || signingUp;

  const error = signInState.error ?? signUpState.error ?? initialError;
  const message = signUpState.message;

  return (
    <div className="stack">
      {error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="notice notice-info">
          {message}
        </p>
      )}

      <form className="stack" action={signInAction}>
        <input type="hidden" name="next" value={next} />
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" autoComplete="current-password" minLength={8} required />
        </label>
        <div className="row">
          <button type="submit" className="button" disabled={busy}>
            {signingIn ? "Signing in…" : "Sign in"}
          </button>
          <button type="submit" formAction={signUpAction} className="button button-secondary" disabled={busy}>
            {signingUp ? "Creating account…" : "Create account"}
          </button>
        </div>
      </form>

      {google && (
        <>
          <p className="divider">or</p>

          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={next} />
            <button type="submit" className="button button-secondary button-wide" disabled={busy}>
              Continue with Google
            </button>
          </form>
        </>
      )}
    </div>
  );
}
