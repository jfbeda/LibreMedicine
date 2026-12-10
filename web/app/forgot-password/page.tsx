import type { Metadata } from "next";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password · LibreMedicine" };

export default function ForgotPasswordPage() {
  return (
    <main className="container narrow">
      <h1>Forgot your password?</h1>
      <p className="muted">
        Enter the email you signed up with and we&apos;ll send you a link to choose a new password.
      </p>
      <ForgotPasswordForm />
      <p className="muted small">
        An account made without an email can&apos;t be reset this way, as there&apos;s nowhere to send the link.
      </p>
    </main>
  );
}
