/**
 * LibreMedicine's own practice tools, listed on /resources (41.2, 43.1). The owner wants
 * tools built into the site rather than links to other websites. Each tool lives at
 * /resources/<slug>; add an entry here (and its path in lib/auth/public-paths.ts) when
 * one is ready. The page and its footer link stay hidden while the list is empty.
 */
export type Resource = {
  /** The address under /resources, e.g. "abg". */
  slug: string;
  /** Used as the link text and heading. */
  title: string;
  /** One sentence on what it offers. */
  description: string;
};

export const RESOURCES: Resource[] = [
  {
    slug: "abg",
    title: "Arterial blood gases (ABG) (Beta)",
    description:
      "Practise reading made-up gases, or type one in and have it worked through step by step: pH, the primary problem, compensation, the anion gap and oxygen.",
  },
  {
    slug: "apgar",
    title: "APGAR score (Beta)",
    description: "Practise scoring newborns from a short description, or score one sign by sign.",
  },
  {
    slug: "bishop",
    title: "Bishop's score (Beta)",
    description:
      "Practise scoring the cervix before induction of labour from examination findings, or score one finding by finding.",
  },
  {
    slug: "parity",
    title: "Gravidity and parity (Beta)",
    description: "Practise working out G and P from a short obstetric history, or list the pregnancies and work it out.",
  },
];

/** True when the page has something to show (and the footer links to it). */
export function hasResources(list: Resource[] = RESOURCES): boolean {
  return list.length > 0;
}

/** The tool's address. */
export const resourceHref = (r: Resource) => `/resources/${r.slug}`;
