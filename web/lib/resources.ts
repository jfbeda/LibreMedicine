/**
 * Outside practice websites listed on /resources (41.2). Add one entry per site the owner
 * has chosen; the page and its footer link stay hidden while the list is empty.
 * Only list sites that are free to use; say in `note` if one needs an account.
 */
export type Resource = {
  /** What it practises, e.g. "Arterial blood gases (ABG)". Used as the heading. */
  topic: string;
  /** The site's own name, used as the link text. */
  name: string;
  /** Full address, https only. */
  url: string;
  /** One sentence on what it offers. */
  description: string;
  /** Optional, e.g. "Needs a free account." */
  note?: string;
};

export const RESOURCES: Resource[] = [
  {
    topic: "Arterial blood gases (ABG)",
    name: "Loyola University Chicago: ABG interpretation",
    url: "https://www.stritch.luc.edu/lumen/meded/medicine/skills/abg/intro.htm",
    description:
      "A free step-by-step lesson on reading an arterial blood gas (ventilation, oxygenation and oxygen transport), with worked cases.",
  },
];

/** True when the page has something to show (and the footer links to it). */
export function hasResources(list: Resource[] = RESOURCES): boolean {
  return list.length > 0;
}

/** Only https addresses are allowed, so a typo can't turn into a javascript: or http link. */
export function isSafeResourceUrl(url: string): boolean {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}
