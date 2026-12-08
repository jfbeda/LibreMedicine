import { describe, expect, it } from "vitest";
import { loginModeHref, parseLoginMode } from "./login-mode";
import { START_PATH } from "./routes";

describe("parseLoginMode", () => {
  it("is signup only for ?mode=signup", () => {
    expect(parseLoginMode("signup")).toBe("signup");
    expect(parseLoginMode(undefined)).toBe("signin");
    expect(parseLoginMode("SIGNUP")).toBe("signin");
    expect(parseLoginMode("admin")).toBe("signin");
  });
});

describe("loginModeHref", () => {
  it("links to each mode, keeping next unless it's the default", () => {
    expect(loginModeHref("signin")).toBe("/login");
    expect(loginModeHref("signup")).toBe("/login?mode=signup");
    expect(loginModeHref("signup", START_PATH)).toBe("/login?mode=signup");
    expect(loginModeHref("signup", "/submit")).toBe("/login?mode=signup&next=%2Fsubmit");
    expect(loginModeHref("signin", "/practice?x=1")).toBe("/login?next=%2Fpractice%3Fx%3D1");
  });
});
