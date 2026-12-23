import { describe, expect, it } from "vitest";
import { RESOURCES, hasResources, isSafeResourceUrl } from "./resources";

describe("resources", () => {
  it("allows only https addresses", () => {
    expect(isSafeResourceUrl("https://example.org/abg")).toBe(true);
    expect(isSafeResourceUrl("http://example.org")).toBe(false);
    expect(isSafeResourceUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeResourceUrl("not a url")).toBe(false);
  });

  it("is shown only with at least one entry", () => {
    expect(hasResources([])).toBe(false);
    expect(hasResources([{ topic: "T", name: "N", url: "https://example.org", description: "D" }])).toBe(true);
  });

  it("lists only https sites, each with every field filled in", () => {
    for (const r of RESOURCES) {
      expect(isSafeResourceUrl(r.url)).toBe(true);
      expect(r.topic && r.name && r.description).toBeTruthy();
    }
  });
});
