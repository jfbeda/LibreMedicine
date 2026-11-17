import { describe, expect, it } from "vitest";
import { isWithdrawn, WITHDRAW_AT_REPORTERS } from "./flags";

describe("isWithdrawn", () => {
  it("withdraws at the reporter threshold", () => {
    expect(isWithdrawn(WITHDRAW_AT_REPORTERS - 1)).toBe(false);
    expect(isWithdrawn(WITHDRAW_AT_REPORTERS)).toBe(true);
  });
});
