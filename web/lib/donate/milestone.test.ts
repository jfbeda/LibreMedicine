import { describe, expect, it } from "vitest";
import {
  milestoneCount,
  isMilestone,
  milestoneHeading,
  milestoneTotalLine,
  milestoneKind,
  milestoneMessage,
  parseShownMilestones,
  shouldShowMilestone,
  withShownMilestone,
} from "./milestone";

describe("isMilestone", () => {
  it("is every 20 questions", () => {
    for (const n of [20, 40, 100, 120, 200, 1300]) expect(isMilestone(n)).toBe(true);
  });
  it("is not zero, in between, negative or fractional", () => {
    for (const n of [0, 1, 19, 99, 101, 150, -100, 100.5, NaN]) expect(isMilestone(n)).toBe(false);
  });
});

describe("milestoneKind (36.2)", () => {
  it("is the thank-you every 100, and the write-a-question note at the other multiples of 20", () => {
    for (const n of [100, 200, 1300]) expect(milestoneKind(n)).toBe("donate");
    for (const n of [20, 40, 60, 80, 120, 1320]) expect(milestoneKind(n)).toBe("write");
  });
});

describe("parseShownMilestones", () => {
  it("reads a stored list", () => {
    expect(parseShownMilestones("[100,200]")).toEqual([100, 200]);
  });
  it("ignores missing, broken or odd data", () => {
    expect(parseShownMilestones(null)).toEqual([]);
    expect(parseShownMilestones("not json")).toEqual([]);
    expect(parseShownMilestones('{"a":1}')).toEqual([]);
    expect(parseShownMilestones('[100,"200",150,300,40]')).toEqual([100, 300, 40]);
  });
});

describe("shouldShowMilestone", () => {
  it("shows a milestone not shown before", () => {
    expect(shouldShowMilestone(100, [])).toBe(true);
    expect(shouldShowMilestone(200, [100])).toBe(true);
    expect(shouldShowMilestone(20, [])).toBe(true);
  });
  it("doesn't show it twice, between milestones, or without a count", () => {
    expect(shouldShowMilestone(100, [100])).toBe(false);
    expect(shouldShowMilestone(101, [])).toBe(false);
    expect(shouldShowMilestone(undefined, [])).toBe(false);
  });
});

describe("withShownMilestone", () => {
  it("adds, sorts and removes repeats", () => {
    expect(withShownMilestone([200], 100)).toEqual([100, 200]);
    expect(withShownMilestone([100], 100)).toEqual([100]);
  });
  it("keeps the list short", () => {
    const many = Array.from({ length: 60 }, (_, i) => (i + 1) * 100);
    const kept = withShownMilestone(many, 6100);
    expect(kept).toHaveLength(50);
    expect(kept.at(-1)).toBe(6100);
  });
});

describe("milestoneHeading", () => {
  it("names the count, with a thousands separator", () => {
    expect(milestoneHeading(100)).toBe("You've done 100 questions so far!");
    expect(milestoneHeading(1200)).toBe("You've done 1,200 questions so far!");
  });
});

describe("milestoneTotalLine (39.1)", () => {
  it("names different questions and every answer, in the owner's wording", () => {
    expect(milestoneTotalLine(100, 344)).toBe(
      "You've now tried 100 different questions (344 answers in total, counting repeats).",
    );
    expect(milestoneTotalLine(1000, 1234)).toBe(
      "You've now tried 1,000 different questions (1,234 answers in total, counting repeats).",
    );
  });

  it("is left out when the total is missing or can't be right", () => {
    expect(milestoneTotalLine(100, undefined)).toBeNull();
    expect(milestoneTotalLine(100, 99)).toBeNull();
  });
});

describe("milestoneCount (35.1)", () => {
  it("counts different questions, and only on a first answer to this question", () => {
    expect(milestoneCount(100, 1)).toBe(100);
    expect(milestoneCount(100, 2)).toBeUndefined(); // going back over an old question
    expect(milestoneCount(undefined, 1)).toBeUndefined(); // before migration 0028
    expect(milestoneCount(100, undefined)).toBeUndefined();
  });
});

describe("milestoneMessage", () => {
  it("names the running total", () => {
    expect(milestoneMessage(200)).toContain("out of the last 200 questions you have done");
    expect(milestoneMessage(1200)).toContain("out of the last 1,200 questions");
  });
});
