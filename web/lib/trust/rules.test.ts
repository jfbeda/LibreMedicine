import { describe, expect, it } from "vitest";
import { canChangeRole, reportAccuracy, reviewerGaps, suggestReviewer } from "./rules";

const stats = (acceptedQuestions: number, upheldReports: number, dismissedReports = 0) => ({
  acceptedQuestions,
  upheldReports,
  dismissedReports,
});

describe("reviewer suggestions", () => {
  it("suggests someone who meets every part of the bar", () => {
    expect(reviewerGaps(stats(5, 3, 1))).toEqual([]);
    expect(suggestReviewer("contributor", stats(5, 3, 1))).toBe(true);
  });

  it("lists what's missing", () => {
    expect(reviewerGaps(stats(2, 1))).toEqual(["3 more accepted question(s)", "2 more upheld error report(s)"]);
  });

  it("requires accurate reports", () => {
    expect(reviewerGaps(stats(10, 3, 2)).join()).toMatch(/accuracy/); // 60%
    expect(reviewerGaps(stats(10, 3, 1))).toEqual([]); // 75%
  });

  it("never suggests people who are already reviewers or admins", () => {
    expect(suggestReviewer("reviewer", stats(50, 50))).toBe(false);
    expect(suggestReviewer("admin", stats(50, 50))).toBe(false);
  });
});

describe("reportAccuracy", () => {
  it("is 0 with no closed reports", () => {
    expect(reportAccuracy(stats(0, 0, 0))).toBe(0);
    expect(reportAccuracy(stats(0, 3, 1))).toBe(0.75);
  });
});

describe("canChangeRole", () => {
  it("allows admins to set any valid role on others", () => {
    expect(canChangeRole({ actorId: "a", targetId: "b", targetRole: "reviewer" })).toBeNull();
  });

  it("stops admins demoting themselves", () => {
    expect(canChangeRole({ actorId: "a", targetId: "a", targetRole: "user" })).toMatch(/own admin/);
    expect(canChangeRole({ actorId: "a", targetId: "a", targetRole: "admin" })).toBeNull();
  });

  it("rejects unknown roles", () => {
    expect(canChangeRole({ actorId: "a", targetId: "b", targetRole: "superuser" })).toMatch(/valid role/);
  });
});
