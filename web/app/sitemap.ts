import type { MetadataRoute } from "next";

const SITE = "https://libremedicine.vercel.app";

/**
 * The sitemap, served at /sitemap.xml: the pages search engines should find. Only pages a
 * logged-out visitor can open (lib/auth/public-paths.ts), leaving out the account pages
 * (login, password reset, goodbye). Update SITE if the site moves to its own domain.
 */
const PATHS = ["/", "/manifesto", "/try", "/behind-the-scenes", "/licences", "/feedback", "/privacy", "/terms", "/support", "/resources", "/resources/abg", "/resources/apgar", "/resources/bishop", "/resources/parity"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `${SITE}${path}` }));
}
