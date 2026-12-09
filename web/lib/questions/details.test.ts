import { describe, expect, it } from "vitest";
import { detailChoices, EXAM_PATTERN, LOCATION_PATTERN, tidyExam, tidyLocation } from "./details";

describe("detailChoices (33.12)", () => {
  it("offers the standard choices first, then others used in the bank, each once", () => {
    const c = detailChoices([
      { location: "IE", exam: "USMLE-1" },
      { location: "UK", exam: "UKMLA" },
      { location: "AUS" },
      { location: "IE" },
      {},
    ]);
    expect(c.locations).toEqual(["UK", "AUS", "IE"]);
    expect(c.exams).toEqual(["UKMLA", "USMLE-1"]);
  });

  it("leaves out values that don't follow the rules", () => {
    expect(detailChoices([{ location: "uk", exam: "bad exam" }])).toEqual({ locations: ["UK"], exams: ["UKMLA"] });
  });
});

describe("tidyLocation and tidyExam", () => {
  it("turn what people type into valid codes", () => {
    expect(tidyLocation(" ie ")).toBe("IE");
    expect(LOCATION_PATTERN.test(tidyLocation("Aus"))).toBe(true);
    expect(tidyExam("usmle step 1")).toBe("USMLE-STEP-1");
    expect(EXAM_PATTERN.test(tidyExam("PLAB 2!"))).toBe(true);
  });
});
