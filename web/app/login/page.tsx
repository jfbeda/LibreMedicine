import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { loginErrorMessage } from "@/lib/auth/errors";
import { googleLoginEnabled } from "@/lib/auth/google";
import { parseLoginMode } from "@/lib/auth/login-mode";
import { safeNextPath } from "@/lib/auth/redirect";
import { START_PATH } from "@/lib/auth/routes";
import { isAdminConfigured } from "@/lib/supabase/admin";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Reads ?next=, ?mode= and ?error= (request data), so it renders inside a Suspense boundary.
 * ?error= is a code mapped to a fixed message; its text is never shown as given.
 */
async function LoginFormWithParams({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = first(params.next);
  return (
    <LoginForm
      next={next ? safeNextPath(next) : START_PATH}
      initialError={loginErrorMessage(first(params.error))}
      google={googleLoginEnabled()}
      mode={parseLoginMode(first(params.mode))}
      accountsWithoutEmail={isAdminConfigured()}
    />
  );
}

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const google = googleLoginEnabled();
  // Sign-up without an email and sign-in by username need the service role key (39.13).
  const withoutEmail = isAdminConfigured();
  return (
    <main className="container narrow">
      <h1>Log in or create an account</h1>
      <p className="muted">
        {withoutEmail
          ? "Sign in with your username or email, or create an account with just a username and a password"
          : "Use your email and a password"}
        {google ? ", or your Google account" : ""}. See what we store in our{" "}
        <Link href="/privacy">privacy notice</Link>.
      </p>
      <Suspense fallback={<LoginForm next={START_PATH} google={google} accountsWithoutEmail={withoutEmail} />}>
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
