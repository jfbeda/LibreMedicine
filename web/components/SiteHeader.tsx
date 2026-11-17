import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function getUserEmail(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.email ?? null;
  } catch {
    return null;
  }
}

function LoginLink() {
  return (
    <Link href="/login" className="button">
      Log in
    </Link>
  );
}

/** Reads the session cookie, so it streams in behind a Suspense boundary. */
async function AuthStatus() {
  const email = await getUserEmail();
  if (!email) return <LoginLink />;

  return (
    <form action={signOut} className="row">
      <Link href="/topics">Topics</Link>
      <span className="muted small">{email}</span>
      <button type="submit" className="button button-secondary">
        Sign out
      </button>
    </form>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container row spread">
        <Link href="/" className="brand">
          LibreMedicine
        </Link>
        <Suspense fallback={<LoginLink />}>
          <AuthStatus />
        </Suspense>
      </div>
    </header>
  );
}
