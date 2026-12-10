import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/user";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { visibleEmail } from "@/lib/auth/no-email";

export const metadata: Metadata = { title: "Choose a new password · LibreMedicine" };

async function ResetPassword() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <p className="notice">
        This link has expired or has already been used. <Link href="/forgot-password">Request a new one</Link>.
      </p>
    );
  }
  return (
    <div className="stack">
      {visibleEmail(user.email) && <p className="muted">For {visibleEmail(user.email)}.</p>}
      <ResetPasswordForm />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="container narrow">
      <h1>Choose a new password</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <ResetPassword />
      </Suspense>
    </main>
  );
}
