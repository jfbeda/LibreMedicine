"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useAppPlatform } from "@/lib/app/native-client";
import { type LoginMode, loginModeHref } from "@/lib/auth/login-mode";
import { NO_EMAIL_CONSENT } from "@/lib/auth/no-email";
import { PASSWORDS_DIFFER } from "@/lib/auth/password";
import { USERNAME_PRIVACY_NOTE } from "@/lib/auth/username";
import { type AuthFormState, signIn, signInWithGoogle, signUp } from "./actions";

const initialState: AuthFormState = {};

export function LoginForm({
  next,
  initialError,
  google = false,
  mode = "signin",
  accountsWithoutEmail = false,
}: {
  next: string;
  initialError?: string;
  /** Show "Continue with Google" (only when NEXT_PUBLIC_GOOGLE_LOGIN is true, task 21.4). */
  google?: boolean;
  /** "signup" shows the Create account form, with a username (26.1). */
  mode?: LoginMode;
  /** Email optional at sign-up, and sign-in by username (39.13; needs the service role key). */
  accountsWithoutEmail?: boolean;
}) {
  const [signInState, signInAction, signingIn] = useActionState(signIn, initialState);
  const [signUpState, signUpAction, signingUp] = useActionState(signUp, initialState);
  const busy = signingIn || signingUp;
  // The "no email" tick box shows while the email box is empty (39.13).
  const [signUpEmail, setSignUpEmail] = useState("");
  const withoutEmail = accountsWithoutEmail && signUpEmail.trim() === "";
  // Typed twice at sign-up (40.1); the note shows once the second box has something in it.
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm !== "" && confirm !== password;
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
          <label className="field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                const repeat = e.target.form?.elements.namedItem("password_confirm");
                if (repeat instanceof HTMLInputElement && repeat.value) {
                  repeat.setCustomValidity(repeat.value === e.target.value ? "" : PASSWORDS_DIFFER);
                }
              }}
            />
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input
              name="password_confirm"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                // The browser refuses to submit until they match, and says why (40.1).
                e.target.setCustomValidity(e.target.value === password ? "" : PASSWORDS_DIFFER);
              }}
              aria-describedby={mismatch ? "password-mismatch" : undefined}
              aria-invalid={mismatch || undefined}
            />
          </label>
          {mismatch && (
            <p id="password-mismatch" className="small field-error">
              {PASSWORDS_DIFFER}
            </p>
          )}
          <label className="field">
            <span>{accountsWithoutEmail ? "Email (optional)" : "Email"}</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              required={!accountsWithoutEmail}
              value={signUpEmail}
              onChange={(e) => setSignUpEmail(e.target.value)}
              aria-describedby="email-note"
            />
          </label>
          <p id="email-note" className="muted small">
            {accountsWithoutEmail
              ? "Lets you reset your password if you forget it. Never shown publicly."
              : "Never shown publicly."}
          </p>
          {withoutEmail && (
            <label className="row">
              <input type="checkbox" name="no_email_ok" required />
              <span>{NO_EMAIL_CONSENT}</span>
            </label>
          )}
          <p className="muted small">
            By creating an account you agree to the <Link href="/terms">terms of use</Link>. See what we store in our{" "}
            <Link href="/privacy">privacy notice</Link>.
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
          {accountsWithoutEmail ? (
            <label className="field">
              <span>Username or email</span>
              <input name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
            </label>
          ) : (
            <label className="field">
              <span>Email</span>
              <input name="email" type="email" autoComplete="email" required />
            </label>
          )}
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
