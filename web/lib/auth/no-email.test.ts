import { describe, expect, it } from "vitest";
import {
  addEmailError,
  addEmailReminderDue,
  exactIlikePattern,
  isNoEmailAddress,
  loginKind,
  makeNoEmailAddress,
  tidyUsername,
  visibleEmail,
} from "./no-email";

describe("no-email addresses (39.13)", () => {
  it("makes a random address on the reserved domain", () => {
    const address = makeNoEmailAddress("0123456789abcdef01234567");
    expect(address).toBe("0123456789abcdef01234567@no-email.invalid");
    expect(isNoEmailAddress(address)).toBe(true);
    expect(() => makeNoEmailAddress("short")).toThrow();
    expect(() => makeNoEmailAddress("Ana B 0123456789abcdef0123")).toThrow();
  });

  it("treats every .invalid address as one that can't receive mail", () => {
    expect(isNoEmailAddress("x@NO-EMAIL.INVALID")).toBe(true);
    expect(isNoEmailAddress("rls-test@example.invalid")).toBe(true);
    expect(isNoEmailAddress("ana@example.org")).toBe(false);
    expect(isNoEmailAddress("ana@invalid.org")).toBe(false);
    expect(isNoEmailAddress(undefined)).toBe(false);
  });

  it("never shows a placeholder as someone's email", () => {
    expect(visibleEmail("ana@example.org")).toBe("ana@example.org");
    expect(visibleEmail("abc@no-email.invalid")).toBeNull();
    expect(visibleEmail(undefined)).toBeNull();
  });
});

describe("sign-in by username or email", () => {
  it("takes anything with @ as an email", () => {
    expect(loginKind("ana@example.org")).toBe("email");
    expect(loginKind("Ana B")).toBe("username");
  });

  it("tidies a typed username like the sign-up form", () => {
    expect(tidyUsername("  Ana   B ")).toBe("Ana B");
  });

  it("matches a username exactly, not as a pattern", () => {
    expect(exactIlikePattern("ana_b")).toBe("ana\\_b");
    expect(exactIlikePattern("100%")).toBe("100\\%");
    expect(exactIlikePattern("a\\b")).toBe("a\\\\b");
  });
});

describe("addEmailReminderDue", () => {
  it("is due every 40, except where the thank-you shows", () => {
    const due = [20, 40, 80, 120, 160, 200, 240, 400, 440].filter((n) => addEmailReminderDue(n));
    expect(due).toEqual([40, 80, 120, 160, 240, 440]);
    expect(addEmailReminderDue(undefined)).toBe(false);
    expect(addEmailReminderDue(0)).toBe(false);
  });
});

describe("addEmailError", () => {
  it("needs a real address, typed the same twice", () => {
    expect(addEmailError("", "")).toBe("Enter your email address.");
    expect(addEmailError("ana", "ana")).toMatch(/doesn't look like/);
    expect(addEmailError("x@no-email.invalid", "x@no-email.invalid")).toMatch(/real email/);
    expect(addEmailError("ana@example.org", "ana@example.com")).toMatch(/don't match/);
    expect(addEmailError(" ana@example.org ", "ANA@example.org")).toBeNull();
  });
});
