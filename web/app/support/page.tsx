import type { Metadata } from "next";
import Link from "next/link";
import { DonateLink } from "./DonateLink";

export const metadata: Metadata = {
  title: "Support · LibreMedicine",
  description: "Help keep LibreMedicine free.",
};

/** 41.1: a page linking to the owner's Buy Me a Coffee page, linked from the footer. */
export default function SupportPage() {
  return (
    <main className="container prose">
      <h1>Support LibreMedicine</h1>
      <p>
        LibreMedicine is free to use, but it&apos;s not free to run. If it has helped you, please consider a small
        donation to keep the project going, especially for those for whom paying for question banks is simply not an
        option. All of the donations received go to keeping the website and the project running.
      </p>
      <DonateLink />
      <h2>Other ways to help</h2>
      <ul>
        <li>
          <Link href="/submit">Write a question</Link> on a topic you know well.
        </li>
        <li>Fix a mistake when you spot one: every question can be edited.</li>
        <li>
          Tell us what could be better on the <Link href="/feedback">Feedback</Link> page.
        </li>
      </ul>
    </main>
  );
}
