import { describe, expect, it } from "vitest";
import { parseDecision, todayInLondon } from "./decision";

describe("parseDecision", () => {
  it("accepts without a comment", () => {
    expect(parseDecision({ decision: "accept", comment: "" })).toEqual({
      ok: true,
      decision: "accept",
      comment: null,
      clinicallyChecked: false,
    });
  });

  it("keeps the clinical check only when accepting", () => {
    expect(parseDecision({ decision: "accept", comment: "", clinicallyChecked: true })).toMatchObject({
      clinicallyChecked: true,
    });
    expect(
      parseDecision({ decision: "changes_requested", comment: "Add a reference", clinicallyChecked: true }),
    ).toMatchObject({ clinicallyChecked: false });
  });

  it.each(["changes_requested", "reject"])("requires a comment to %s", (decision) => {
    expect(parseDecision({ decision, comment: "" }).ok).toBe(false);
    expect(parseDecision({ decision, comment: "Please cite NICE." }).ok).toBe(true);
  });

  it("rejects unknown decisions", () => {
    expect(parseDecision({ decision: "approve-all", comment: "" }).ok).toBe(false);
  });
});

describe("todayInLondon", () => {
  it("formats as YYYY-MM-DD in UK time", () => {
    expect(todayInLondon(new Date("2026-06-30T23:30:00Z"))).toBe("2026-07-01"); // BST
    expect(todayInLondon(new Date("2026-12-31T23:30:00Z"))).toBe("2026-12-31"); // GMT
  });
});
