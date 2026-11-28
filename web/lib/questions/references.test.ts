import { describe, expect, it } from "vitest";
import { referenceDetails, referenceLabel } from "./references";

describe("referenceLabel", () => {
  it("uses the title, or the link when there's no title", () => {
    expect(referenceLabel({ title: "Hypertension in adults", url: "https://example.org/x" })).toBe(
      "Hypertension in adults",
    );
    expect(referenceLabel({ url: "https://example.org/x" })).toBe("https://example.org/x");
  });
});

describe("referenceDetails", () => {
  it("joins publisher and year, leaving out what's missing", () => {
    expect(referenceDetails({ title: "T", publisher: "NICE", year: 2024 })).toBe("NICE, 2024");
    expect(referenceDetails({ title: "T", publisher: "NICE" })).toBe("NICE");
    expect(referenceDetails({ title: "T", year: 2024 })).toBe("2024");
    expect(referenceDetails({ url: "https://example.org/x" })).toBe("");
  });
});
