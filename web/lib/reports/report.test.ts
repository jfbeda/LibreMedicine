import { describe, expect, it } from "vitest";
import { DETAILS_MAX, parseReport } from "./report";

describe("parseReport", () => {
  it("accepts a complete report and trims it", () => {
    expect(parseReport({ reason: "answer_wrong", details: "  The guideline changed.  ", source: "  " })).toEqual({
      ok: true,
      report: { reason: "answer_wrong", details: "The guideline changed.", source: null },
    });
  });

  it("keeps a source when given", () => {
    const r = parseReport({ reason: "reference_problem", details: "Wrong guideline cited.", source: "NICE NG1" });
    expect(r.ok && r.report.source).toBe("NICE NG1");
  });

  it.each([
    [{ reason: "nonsense", details: "Long enough details", source: "" }, /Choose/],
    [{ reason: "other", details: "short", source: "" }, /sentence/],
    [{ reason: "other", details: "x".repeat(DETAILS_MAX + 1), source: "" }, /under/],
    [{ reason: "other", details: "Long enough details", source: "y".repeat(1001) }, /source/],
  ])("rejects %j", (input, pattern) => {
    const r = parseReport(input);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.problems.join(" ")).toMatch(pattern);
  });
});
