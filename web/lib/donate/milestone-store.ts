"use client";

import { parseShownMilestones, withShownMilestone } from "./milestone";

/**
 * The browser side of milestone.ts (27.1): which milestones this device has already
 * shown, in localStorage. A database column would follow people across devices, but it
 * needs a migration for something this small, and seeing the thank-you once per device
 * at most is fine.
 */
const STORAGE_KEY = "lm-donate-milestones";

export function readShownMilestones(): number[] {
  try {
    return parseShownMilestones(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return []; // storage blocked
  }
}

export function rememberShownMilestone(count: number): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(withShownMilestone(readShownMilestones(), count)));
  } catch {
    // Storage blocked: it may show again after a reload, which is harmless.
  }
}
