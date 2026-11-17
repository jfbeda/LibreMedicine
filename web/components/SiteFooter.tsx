import Link from "next/link";
import { DISCLAIMER } from "@/lib/disclaimer";
import { FOOTER_NAV } from "@/lib/nav";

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
          </ul>
        </nav>
        <p className="muted">{DISCLAIMER}</p>
      </div>
    </footer>
  );
}
