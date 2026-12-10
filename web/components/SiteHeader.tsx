import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { LogoMark } from "@/components/Logo";
import { PracticeNavLink } from "@/components/PracticeNavLink";
import { SignOutButton } from "@/components/SignOutButton";
import { getFeedbackNotDone } from "@/lib/feedback/data";
import { feedbackLinkLabel } from "@/lib/feedback/feedback";
import { MAIN_NAV } from "@/lib/nav";
import { visibleEmail } from "@/lib/auth/no-email";

function LoginLink() {
  return (
    <Link href="/login" className="button">
      Log in
    </Link>
  );
}

/**
 * Navigation and account controls. Reads the session cookie, so it streams in
 * behind a Suspense boundary. Desktop: links in a row. Phone: a "Menu" disclosure
 * (a native <details>, so it works with keyboard and without JavaScript).
 */
async function HeaderNav() {
  const user = await getCurrentUser();
  if (!user) return <LoginLink />;
  const role = await getMyRole();
  // Admins see how much feedback is waiting (26.12); nobody else's header queries it.
  const feedback = role === "admin" ? feedbackLinkLabel(await getFeedbackNotDone()) : null;
  const links: { href: string; label: string; ariaLabel?: string }[] = [
    ...MAIN_NAV,
    ...(feedback
      ? [
          { href: "/moderation", label: "Moderation" },
          { href: "/admin/people", label: "People" },
          { href: "/admin/feedback", ...feedback },
        ]
      : []),
  ];

  return (
    <>
      <nav aria-label="Main" className="nav-desktop">
        <ul className="nav-links">
          {links.map((item) => (
            <li key={item.href}>
              {item.href === "/practice" ? (
                <PracticeNavLink label={item.label} />
              ) : (
                <Link href={item.href} aria-label={item.ariaLabel}>
                  {item.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
        <Link href="/account" className="small">
          Account
        </Link>
        <SignOutButton />
      </nav>

      <details className="nav-mobile">
        <summary className="button button-secondary">Menu</summary>
        <nav aria-label="Main" className="nav-mobile-panel">
          <ul className="nav-links nav-links-stacked">
            {links.map((item) => (
              <li key={item.href}>
                {item.href === "/practice" ? (
                  <PracticeNavLink label={item.label} />
                ) : (
                  <Link href={item.href} aria-label={item.ariaLabel}>
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <Link href="/account">Account</Link>
          {visibleEmail(user.email) && <p className="muted small nav-email">Signed in as {visibleEmail(user.email)}</p>}
          <SignOutButton />
        </nav>
      </details>
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container wide header-bar">
        {/* The way home since the Home link went (25.1); the name keeps the visible text (WCAG 2.5.3). */}
        <Link href="/" className="brand" aria-label="LibreMedicine home">
          <LogoMark />
          LibreMedicine
        </Link>
        <Suspense fallback={<span className="button-placeholder" aria-hidden="true" />}>
          <HeaderNav />
        </Suspense>
      </div>
    </header>
  );
}
