import { describe, expect, it } from "vitest";
import { isPublicPath } from "./public-paths";

describe("isPublicPath", () => {
  describe("allows the public pages", () => {
    it.each(["/", "/manifesto", "/licences", "/privacy", "/terms", "/login", "/forgot-password", "/reset-password", "/try", "/feedback", "/goodbye", "/behind-the-scenes", "/support", "/resources", "/resources/abg", "/resources/apgar", "/resources/bishop", "/resources/parity", "/auth", "/auth/callback", "/auth/anything/deeper"])(
      "%s",
      (path) => {
        expect(isPublicPath(path)).toBe(true);
      },
    );

    it.each(["/manifesto/", "/login/", "/auth/"])("allows a trailing slash: %s", (path) => {
      expect(isPublicPath(path)).toBe(true);
    });
  });

  describe("blocks private pages", () => {
    it.each(["/topics", "/topics/cardiology", "/questions/abc-001", "/submit", "/review", "/review/abc-001"])(
      "%s",
      (path) => {
        expect(isPublicPath(path)).toBe(false);
      },
    );
  });

  describe("blocks tricky look-alikes", () => {
    it.each([
      ["/manifesto/x", "child of an exact-only path"],
      ["/login-evil", "shares a prefix with /login"],
      ["/loginx", "no separator after /login"],
      ["/login/x", "child of an exact-only path"],
      ["/manifestos", "shares a prefix with /manifesto"],
      ["/licences/x", "child of an exact-only path"],
      ["/privacy/x", "child of an exact-only path"],
      ["/privacy-policy", "shares a prefix with /privacy"],
      ["/terms/x", "child of an exact-only path"],
      ["/termsx", "shares a prefix with /terms"],
      ["/licenses", "US spelling is not a route"],
      ["/try/x", "child of an exact-only path"],
      ["/trying", "shares a prefix with /try"],
      ["/feedback/x", "child of an exact-only path"],
      ["/goodbye/x", "child of an exact-only path"],
      ["/forgot-password/x", "child of an exact-only path"],
      ["/authors", "shares a prefix with /auth"],
      ["/auth-evil", "shares a prefix with /auth"],
      ["/Login", "different case"],
      ["/MANIFESTO", "different case"],
      ["//", "double slash"],
      ["//evil.com", "protocol-relative URL"],
      ["/login//", "extra slashes"],
    ])("%s (%s)", (path) => {
      expect(isPublicPath(path)).toBe(false);
    });
  });

  describe("blocks path traversal through a public prefix", () => {
    it.each([
      "/auth/../topics",
      "/auth/./callback",
      "/auth/%2e%2e/topics",
      "/auth/%2E%2E/review",
      "/auth/%2e/callback",
      "/auth/..%2ftopics",
      "/auth/..%5ctopics",
      "/auth/%E0%A4%A",
    ])("%s", (path) => {
      expect(isPublicPath(path)).toBe(false);
    });
  });

  describe("blocks malformed input", () => {
    it.each(["", "login", "manifesto", "auth/callback"])("%j", (path) => {
      expect(isPublicPath(path)).toBe(false);
    });
  });
});
