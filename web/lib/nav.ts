/**
 * Main navigation for signed-in users. Only list pages that exist. No "Home" (25.1):
 * the logo, "LibreMedicine home", goes there.
 */
export const MAIN_NAV: { href: string; label: string }[] = [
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
  { href: "/terms", label: "Terms" },
  { href: "/feedback", label: "Feedback" },
  { href: "/behind-the-scenes", label: "Behind the scenes" },
];
