import { describe, expect, it } from "vitest";
import { canRestore, restoreSummary, restoreSummaryProblems } from "./restore";

describe("restoreSummary", () => {
  it("names the version's date in UK time", () => {
    expect(restoreSummary("2026-12-03T10:00:00Z")).toBe("Restored the version from 3 Dec 2026");
    // 23:30 UTC on 30 June is already 1 July in London (summer time).
    expect(restoreSummary("2026-06-30T23:30:00Z")).toBe("Restored the version from 1 Jul 2026");
    expect(restoreSummary("not a date")).toBe("Restored an earlier version");
  });
});

describe("canRestore", () => {
  it("lets admins restore always, and anyone signed in once 0015 has run", () => {
    expect(canRestore({ signedIn: true, admin: true }, false)).toBe(true);
    expect(canRestore({ signedIn: true, admin: false }, false)).toBe(false);
    expect(canRestore({ signedIn: true, admin: false }, true)).toBe(true);
    expect(canRestore({ signedIn: false, admin: false }, true)).toBe(false);
  });
});

describe("restoreSummaryProblems", () => {
  it("limits the summary to 300 characters", () => {
    expect(restoreSummaryProblems("x".repeat(300))).toEqual([]);
    expect(restoreSummaryProblems("x".repeat(301))).toHaveLength(1);
  });
});
