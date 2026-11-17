import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { getCurrentUser } from "@/lib/auth/user";

function LoginLink() {
  return (
    <Link href="/login" className="button">
      Log in
    </Link>
  );
}

/** Reads the session cookie, so it streams in behind a Suspense boundary. */
async function AuthStatus() {
  const user = await getCurrentUser();
  if (!user) return <LoginLink />;

  return (
    <form action={signOut} className="row">
      <Link href="/topics">Topics</Link>
      {user.email && <span className="muted small">{user.email}</span>}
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
