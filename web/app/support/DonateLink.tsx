"use client";

import Link from "next/link";
import { useAppPlatform } from "@/lib/app/native-client";
import { DONATE_URL } from "@/lib/donate/milestone";

/**
 * The Buy Me a Coffee button, left out inside the phone apps (28.1: store rules on
 * payment links), where a plain note shows instead.
 */
export function DonateLink() {
  const inApp = useAppPlatform() !== null;
  if (inApp) {
    return <p className="muted">Donations can be made on the LibreMedicine website.</p>;
  }
  return (
    <p>
      <a href={DONATE_URL} className="button button-large" rel="noopener">
        Support LibreMedicine on Buy Me a Coffee
      </a>
    </p>
  );
}

/** The footer's "Support" link, hidden inside the phone apps like the button. */
export function SupportFooterLink() {
  const inApp = useAppPlatform() !== null;
  if (inApp) return null;
  return (
    <li>
      <Link href="/support">Support</Link>
    </li>
  );
}
