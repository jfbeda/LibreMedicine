import type { Metadata } from "next";
import { Suspense } from "react";
import { safeNextPath } from "@/lib/auth/redirect";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in · LibreMedicine" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads ?next= and ?error= (request data), so it renders inside a Suspense boundary. */
async function LoginFormWithParams({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  return <LoginForm next={safeNextPath(first(params.next))} initialError={first(params.error)} />;
}

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="container narrow">
      <h1>Log in or create an account</h1>
      <p className="muted">Use your email and a password, or your Google account.</p>
      <Suspense fallback={<LoginForm next="/" />}>
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
