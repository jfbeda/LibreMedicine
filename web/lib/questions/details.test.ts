import { describe, expect, it } from "vitest";
import {
  ANY_EXAM,
  detailChoices,
  EXAM_PATTERN,
  isGeneralQuestion,
  LOCATION_PATTERN,
  matchesExam,
  parseExamChoice,
  practiceExams,
  tidyExam,
  tidyLocation,
} from "./details";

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
    expect(c.exams).toEqual(["UKMLA", "GENERAL", "USMLE-1"]);
  });

  it("leaves out values that don't follow the rules", () => {
    expect(detailChoices([{ location: "uk", exam: "bad exam" }])).toEqual({ locations: ["UK"], exams: ["UKMLA", "GENERAL"] });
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

describe("choosing an exam to practise (42.3)", () => {
  it("counts a question with no exam, or GENERAL, as general", () => {
    expect(isGeneralQuestion(undefined)).toBe(true);
    expect(isGeneralQuestion("GENERAL")).toBe(true);
    expect(isGeneralQuestion("UKMLA")).toBe(false);
  });

  it("matches the chosen exam, adding general questions when ticked", () => {
    expect(matchesExam("UKMLA", "UKMLA", false)).toBe(true);
    expect(matchesExam("USMLE-1", "UKMLA", true)).toBe(false);
    expect(matchesExam(undefined, "UKMLA", true)).toBe(true);
    expect(matchesExam("GENERAL", "UKMLA", false)).toBe(false);
    expect(matchesExam("USMLE-1", ANY_EXAM, false)).toBe(true);
  });

  it("offers every exam but GENERAL, and makes stored or sent choices safe", () => {
    expect(practiceExams({ locations: [], exams: ["UKMLA", "GENERAL", "PLAB"] })).toEqual(["UKMLA", "PLAB"]);
    expect(parseExamChoice("PLAB")).toBe("PLAB");
    expect(parseExamChoice("any")).toBe("any");
    expect(parseExamChoice("GENERAL")).toBe("UKMLA");
    expect(parseExamChoice("bad exam")).toBe("UKMLA");
    expect(parseExamChoice(null)).toBe("UKMLA");
  });
});
