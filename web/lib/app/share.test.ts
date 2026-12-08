import { describe, expect, it } from "vitest";
import { isShareCancelled, questionShare, shareMethod } from "./share";

describe("shareMethod", () => {
  it("prefers the app's share sheet, then the browser's, then copying", () => {
    expect(shareMethod({ native: true, webShare: true, clipboard: true })).toBe("native");
    expect(shareMethod({ native: false, webShare: true, clipboard: true })).toBe("web");
    expect(shareMethod({ native: false, webShare: false, clipboard: true })).toBe("copy");
  });
  it("is null when nothing is available", () => {
    expect(shareMethod({ native: false, webShare: false, clipboard: false })).toBeNull();
  });
});

describe("questionShare", () => {
  it("links to the question without giving anything away", () => {
    const details = questionShare("https://example.org/", "resp-pe-001");
    expect(details.url).toBe("https://example.org/questions/resp-pe-001");
    expect(details.title).toMatch(/practice question/);
    expect(details.text).not.toMatch(/answer/i);
  });
  it("encodes the id", () => {
    expect(questionShare("https://example.org", "a b").url).toBe("https://example.org/questions/a%20b");
  });
});

describe("isShareCancelled", () => {
  it("treats closing the share sheet as a cancel", () => {
    expect(isShareCancelled(Object.assign(new Error("x"), { name: "AbortError" }))).toBe(true);
    expect(isShareCancelled(new Error("Share canceled"))).toBe(true);
  });
  it("treats other errors as failures", () => {
    expect(isShareCancelled(new Error("Permission denied"))).toBe(false);
    expect(isShareCancelled(undefined)).toBe(false);
  });
});
