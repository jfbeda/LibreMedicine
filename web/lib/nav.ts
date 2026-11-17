/**
 * Main navigation for signed-in users. Only list pages that exist; later tasks add
 * My questions (12.3) and Write a question (12.1) here.
 */
export const MAIN_NAV: { href: string; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/practice", label: "Practise" },
  { href: "/topics", label: "Topics" },
  { href: "/progress", label: "My progress" },
];

/** Footer links, shown to everyone. */
export const FOOTER_NAV: { href: string; label: string }[] = [
  { href: "/manifesto", label: "Manifesto" },
  { href: "/licences", label: "Licences" },
];
