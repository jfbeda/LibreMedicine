"use client";

import Link from "next/link";
import { resumeHref, savedPosition } from "@/lib/practice/saved-session";
import { useSavedSession } from "@/lib/practice/saved-session-store";

/**
 * The header's Practise link (26.4). While a session is saved in this browser it reads
 * "Practise · 3/10" with a dot, and goes straight back to that question. The state is
 * in the words and the accessible name, not only the dot's colour.
 */
export function PracticeNavLink({ label }: { label: string }) {
  const saved = useSavedSession();
  if (!saved) return <Link href="/practice">{label}</Link>;
  const { number, total } = savedPosition(saved);
  return (
    <Link
      href={resumeHref(saved)}
      className="nav-running"
      aria-label={`${label}, session in progress, question ${number} of ${total}`}
    >
      <span className="nav-dot" aria-hidden="true" />
      {label} · {number}/{total}
    </Link>
  );
}
