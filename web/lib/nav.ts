/**
 * Main navigation for signed-in users. Only list pages that exist.
 */
export const MAIN_NAV: { href: string; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/practice", label: "Practise" },
  { href: "/topics", label: "Topics" },
  { href: "/progress", label: "My progress" },
  { href: "/my-questions", label: "My questions" },
  { href: "/submit", label: "Write a question" },
];

/** Footer links, shown to everyone. */
export const FOOTER_NAV: { href: string; label: string }[] = [
  { href: "/manifesto", label: "Manifesto" },
  { href: "/licences", label: "Licences" },
  { href: "/privacy", label: "Privacy" },
];
