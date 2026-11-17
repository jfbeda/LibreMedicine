import { describe, expect, it } from "vitest";
import {
  daysBetween,
  isReviewDue,
  isWithdrawn,
  RETIRE_MIN_RATINGS,
  REVIEW_MAX_AGE_DAYS,
  shouldFlagForRetirement,
  WITHDRAW_AT_REPORTERS,
} from "./rereview";

describe("isReviewDue", () => {
  it("counts days across a leap year", () => {
    expect(daysBetween("2027-11-17", "2028-11-17")).toBe(366);
  });

  it("is due only after the maximum age", () => {
    expect(isReviewDue("2025-11-17", "2026-11-17")).toBe(false); // exactly 365 days
    expect(isReviewDue("2025-11-16", "2026-11-17")).toBe(true);
    expect(REVIEW_MAX_AGE_DAYS).toBe(365);
  });

  it("is never due for unreviewed questions", () => {
    expect(isReviewDue(null, "2030-01-01")).toBe(false);
  });
});

describe("isWithdrawn", () => {
  it("withdraws at the reporter threshold", () => {
    expect(isWithdrawn(WITHDRAW_AT_REPORTERS - 1)).toBe(false);
    expect(isWithdrawn(WITHDRAW_AT_REPORTERS)).toBe(true);
  });
});

describe("shouldFlagForRetirement", () => {
  it("needs enough ratings", () => {
    expect(shouldFlagForRetirement({ count: RETIRE_MIN_RATINGS - 1, meanStars: 1 })).toBe(false);
    expect(shouldFlagForRetirement(undefined)).toBe(false);
  });

  it("flags consistently low ratings only", () => {
    expect(shouldFlagForRetirement({ count: 30, meanStars: 2.2 })).toBe(true);
    expect(shouldFlagForRetirement({ count: 30, meanStars: 3.5 })).toBe(false);
  });
});
