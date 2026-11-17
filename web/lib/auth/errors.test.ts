import { describe, expect, it } from "vitest";
import { friendlyAuthError, LOGIN_ERROR_MESSAGES, loginErrorCode, loginErrorMessage, loginErrorPath } from "./errors";

describe("loginErrorMessage", () => {
  it("returns nothing when there is no error", () => {
    expect(loginErrorMessage(undefined)).toBeUndefined();
    expect(loginErrorMessage("")).toBeUndefined();
  });

  it.each(Object.keys(LOGIN_ERROR_MESSAGES))("maps the known code %s to its fixed message", (code) => {
    expect(loginErrorMessage(code)).toBe(LOGIN_ERROR_MESSAGES[code as keyof typeof LOGIN_ERROR_MESSAGES]);
  });

  it.each([
    "Your account is locked. Call 0800 000 000 to unlock it.",
    "<script>alert(1)</script>",
    "toString",
    "__proto__",
    "constructor",
  ])("never shows crafted text: %j", (crafted) => {
    expect(loginErrorMessage(crafted)).toBe(LOGIN_ERROR_MESSAGES.auth_failed);
  });
});

describe("loginErrorCode", () => {
  it("keeps known Supabase codes", () => {
    expect(loginErrorCode({ code: "otp_expired" })).toBe("otp_expired");
  });

  it.each([null, undefined, {}, { code: "something_new" }, { code: "hasOwnProperty" }])(
    "falls back to auth_failed for %j",
    (error) => {
      expect(loginErrorCode(error)).toBe("auth_failed");
    },
  );
});

describe("helpers", () => {
  it("builds the login error path", () => {
    expect(loginErrorPath("missing_code")).toBe("/login?error=missing_code");
  });

  it("gives friendly messages for form errors", () => {
    expect(friendlyAuthError({ code: "invalid_credentials" })).toBe(LOGIN_ERROR_MESSAGES.invalid_credentials);
    expect(friendlyAuthError({ message: "Invalid login credentials" })).toBe(LOGIN_ERROR_MESSAGES.invalid_credentials);
    expect(friendlyAuthError({ message: "Database is down" })).toBe("Database is down");
  });
});
