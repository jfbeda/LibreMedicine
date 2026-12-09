"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useAppPlatform } from "@/lib/app/native-client";
import { type LoginMode, loginModeHref } from "@/lib/auth/login-mode";
import { USERNAME_PRIVACY_NOTE } from "@/lib/auth/username";
import { type AuthFormState, signIn, signInWithGoogle, signUp } from "./actions";

const initialState: AuthFormState = {};

export function LoginForm({
  next,
  initialError,
  google = false,
  mode = "signin",
}: {
  next: string;
  initialError?: string;
  /** Show "Continue with Google" (only when NEXT_PUBLIC_GOOGLE_LOGIN is true, task 21.4). */
  google?: boolean;
  /** "signup" shows the Create account form, with a username (26.1). */
  mode?: LoginMode;
}) {
  const [signInState, signInAction, signingIn] = useActionState(signIn, initialState);
  const [signUpState, signUpAction, signingUp] = useActionState(signUp, initialState);
  const busy = signingIn || signingUp;
  const signingUpMode = mode === "signup";
  // Not inside the phone app (28.1): Google refuses sign-in from app web views, and
  // Apple would then require Sign in with Apple too (docs/MOBILE-PLAN.md).
  const inApp = useAppPlatform() !== null;

  const error = (signingUpMode ? signUpState.error : signInState.error) ?? initialError;
  const message = signingUpMode ? signUpState.message : undefined;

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

      {signingUpMode ? (
        <form className="stack" action={signUpAction}>
          <h2>Create an account</h2>
          <input type="hidden" name="next" value={next} />
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label className="field">
            <span>Password</span>
            <input name="password" type="password" autoComplete="new-password" minLength={8} required />
          </label>
          <label className="field">
            <span>Username</span>
            <input
              name="username"
              autoComplete="username"
              minLength={2}
              maxLength={40}
              required
              aria-describedby="username-note"
            />
          </label>
          <p id="username-note" className="muted small">
            {USERNAME_PRIVACY_NOTE}
          </p>
          <p className="muted small">
            By creating an account you agree to the <Link href="/terms">terms of use</Link>.
          </p>
          <p>
            <button type="submit" className="button" disabled={busy}>
              {signingUp ? "Creating account…" : "Create account"}
            </button>
          </p>
          <p className="small">
            Already have an account? <Link href={loginModeHref("signin", next)}>Sign in</Link>
          </p>
        </form>
      ) : (
        <form className="stack" action={signInAction}>
          <h2>Sign in</h2>
          <input type="hidden" name="next" value={next} />
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label className="field">
            <span>Password</span>
            <input name="password" type="password" autoComplete="current-password" minLength={8} required />
          </label>
          <p className="small">
            <Link href="/forgot-password">Forgot your password?</Link>
          </p>
          <p>
            <button type="submit" className="button" disabled={busy}>
              {signingIn ? "Signing in…" : "Sign in"}
            </button>
          </p>
          <p className="small">
            New here? <Link href={loginModeHref("signup", next)}>Create an account</Link>
          </p>
        </form>
      )}

      {google && !inApp && (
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
