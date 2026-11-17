import { describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";

describe("safeNextPath", () => {
  it.each(["/", "/topics", "/questions/abc-001?from=browse", "/review#top"])("keeps in-site path %s", (path) => {
    expect(safeNextPath(path)).toBe(path);
  });

  it.each([
    [null, "missing"],
    [undefined, "missing"],
    ["", "empty"],
    ["topics", "not starting with /"],
    ["https://evil.com", "absolute URL"],
    ["//evil.com", "protocol-relative URL"],
    ["/\\evil.com", "backslash trick"],
    ["/\nevil", "control character"],
    ["javascript:alert(1)", "script URL"],
  ] as [string | null | undefined, string][])("falls back to / for %j (%s)", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });
});
