import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser, getMyDisplayName } from "@/lib/auth/user";
import { UsernameForm } from "./UsernameForm";

export const metadata: Metadata = { title: "Account · LibreMedicine" };

async function Account() {
  const user = await getCurrentUser();
  if (!user) return <p className="notice">Please log in to see your account.</p>;
  return (
    <div className="stack">
      {user.email && (
        <p className="muted">
          Signed in as {user.email} (never shown publicly). See our <Link href="/privacy">privacy notice</Link>.
        </p>
      )}
      <UsernameForm current={await getMyDisplayName()} />
    </div>
  );
}

export default function AccountPage() {
  return (
    <main className="container">
      <h1>Account</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}
