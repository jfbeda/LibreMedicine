/**
 * Route rules: which paths a logged-out visitor may see.
 *
 * Public:  "/", "/manifesto", "/licences", "/privacy", "/terms" (32.3), "/login", "/try" (26.2), "/feedback" (26.7),
 *          "/behind-the-scenes" (34.2), "/support" and "/resources" (41.1, 41.2), "/resources/abg", "/resources/apgar", "/resources/bishop" and "/resources/parity" (43.1 to 43.3, 45.1), "/forgot-password" and "/reset-password" (37.1),
 *          "/goodbye" (after deleting an account, 28.4), Google Search Console's ownership file
 *          (public/googled10e712712b2b8cd.html; keep it, or verification lapses), and "/auth" plus anything under it.
 * Blocked: everything else, including look-alikes such as "/manifesto/x", "/login-evil"
 *          and "/authors". Matching is exact and case-sensitive, like Next.js routes.
 *
 * Kept as a small pure function so it can be unit tested (task 5.6).
 */

/** Paths that are public only as an exact match (a trailing slash is allowed). */
const EXACT_PUBLIC_PATHS = ["/", "/manifesto", "/support", "/resources", "/resources/abg", "/resources/apgar", "/resources/bishop", "/resources/parity", "/licences", "/privacy", "/terms", "/login", "/forgot-password", "/reset-password", "/try", "/feedback", "/goodbye", "/behind-the-scenes", "/googled10e712712b2b8cd.html"];

/** Paths that are public along with everything beneath them. */
const PUBLIC_PREFIXES = ["/auth"];

export function isPublicPath(pathname: string): boolean {
  if (!pathname.startsWith("/")) return false;
  // Refuse empty segments ("//", "/login//") so they can't collapse into a public path.
  if (pathname.includes("//")) return false;

  // Refuse anything with dot segments ("/auth/../topics", also percent-encoded),
  // so a prefix match can never be used to reach a private page.
  const segments = pathname.split("/");
  for (const segment of segments) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return false; // malformed encoding
    }
    if (decoded === "." || decoded === ".." || decoded.includes("/") || decoded.includes("\\")) {
      return false;
    }
  }

  // Treat "/login/" the same as "/login" (but keep "/" as is).
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;

  if (EXACT_PUBLIC_PATHS.includes(path)) return true;
  return PUBLIC_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
