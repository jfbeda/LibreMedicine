import { describe, expect, it } from "vitest";
import { isWithdrawn, RETIRE_MIN_RATINGS, shouldFlagForRetirement, WITHDRAW_AT_REPORTERS } from "./flags";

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
