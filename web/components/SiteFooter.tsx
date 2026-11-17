import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container row spread small">
        <nav aria-label="Footer" className="row">
          <Link href="/manifesto">Manifesto</Link>
        </nav>
        <p className="muted">A study aid, not clinical advice. Questions are drafts awaiting clinical review.</p>
      </div>
    </footer>
  );
}
