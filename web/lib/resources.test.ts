import { describe, expect, it } from "vitest";
import { isPublicPath } from "./auth/public-paths";
import { RESOURCES, hasResources, resourceHref } from "./resources";

describe("resources", () => {
  it("is shown only with at least one entry", () => {
    expect(hasResources([])).toBe(false);
    expect(hasResources([{ slug: "x", title: "T", description: "D" }])).toBe(true);
  });

  it("lists tools with every field filled in, each at a public address", () => {
    for (const r of RESOURCES) {
      expect(r.slug).toMatch(/^[a-z0-9-]+$/);
      expect(r.title && r.description).toBeTruthy();
      expect(isPublicPath(resourceHref(r))).toBe(true);
    }
  });
});
