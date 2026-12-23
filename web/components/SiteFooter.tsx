import Link from "next/link";
import { FOOTER_NAV } from "@/lib/nav";
import { SupportFooterLink } from "@/app/support/DonateLink";
import { hasResources } from "@/lib/resources";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container wide footer-bar small">
        <nav aria-label="Footer">
          <ul className="nav-links">
            {FOOTER_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
            {hasResources() && (
              <li>
                <Link href="/resources">Resources</Link>
              </li>
            )}
            <SupportFooterLink />
          </ul>
        </nav>
      </div>
    </footer>
  );
}
