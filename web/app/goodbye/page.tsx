import type { Metadata } from "next";
import Link from "next/link";
import { ClearSavedSession } from "@/app/practice/results/ClearSavedSession";
import { ClearOfflineData } from "@/components/OfflineSync";

export const metadata: Metadata = {
  title: "Account deleted · LibreMedicine",
  robots: { index: false },
};

/** Shown after someone deletes their account (28.4). Public: they're signed out by then. */
export default function GoodbyePage() {
  return (
    <main className="container prose">
      {/* A practice session saved in this browser belonged to the deleted account. */}
      <ClearSavedSession />
      <ClearOfflineData />
      <h1>Your account has been deleted</h1>
      <p>
        Your login, answers, ratings and the rest of your personal data are gone. Questions you wrote stay in the bank
        for others to learn from, without your name.
      </p>
      <p>Thank you for being part of LibreMedicine. You&apos;re welcome back any time.</p>
      <p className="row">
        <Link href="/" className="button">
          Go to the home page
        </Link>
        <Link href="/try" className="button button-secondary">
          Try 10 questions
        </Link>
      </p>
    </main>
  );
}
