import { describe, expect, it } from "vitest";
import { findPoint, pointId, referenceDetails, referenceLabel } from "./references";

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

describe("findPoint and pointId (47.1)", () => {
  const refs = [
    { title: "One", points: [{ label: "1.3.4", text: "Offer X." }] },
    { title: "Two", points: [{ label: "Rec 2.1", text: "Consider Y." }] },
  ];

  it("finds the point a note names, loosely, in the first cited reference that has it", () => {
    expect(findPoint(refs, [1], "1.3.4")).toEqual({ referenceNumber: 1, index: 0 });
    expect(findPoint(refs, [1, 2], "  rec   2.1 ")).toEqual({ referenceNumber: 2, index: 0 });
  });

  it("returns null for other notes, no note, or a reference that doesn't exist", () => {
    expect(findPoint(refs, [1], "p. 3")).toBeNull();
    expect(findPoint(refs, [1], undefined)).toBeNull();
    expect(findPoint(refs, [9], "1.3.4")).toBeNull();
  });

  it("gives each point an id under its reference", () => {
    expect(pointId(2, 0)).toBe("reference-2-point-1");
  });
});
