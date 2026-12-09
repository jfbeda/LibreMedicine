import { describe, expect, it } from "vitest";
import { newPasswordError } from "./password";

describe("newPasswordError", () => {
  it("accepts a long enough password typed twice", () => {
    expect(newPasswordError("correct horse", "correct horse")).toBeNull();
  });

  it("asks for a password when it is empty", () => {
    expect(newPasswordError("", "")).toBe("Enter a new password.");
  });

  it("refuses a password under 8 characters", () => {
    expect(newPasswordError("short", "short")).toMatch(/at least 8/);
  });

  it("refuses two different passwords", () => {
    expect(newPasswordError("long enough 1", "long enough 2")).toMatch(/don't match/);
  });
});
