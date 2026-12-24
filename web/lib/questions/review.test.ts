import { describe, expect, it } from "vitest";
import { parseReviewLetter, reviewHref } from "./review";

describe("opening a question already answered (54.1)", () => {
  it("links with the letter chosen", () => {
    expect(reviewHref("asthma-abc123", "B")).toBe("/questions/asthma-abc123?review=B");
  });

  it("reads only a letter the question has", () => {
    expect(parseReviewLetter("B", ["A", "B", "C", "D"])).toBe("B");
    expect(parseReviewLetter("E", ["A", "B", "C", "D"])).toBeNull();
    expect(parseReviewLetter("b", ["A", "B", "C", "D"])).toBeNull();
    expect(parseReviewLetter(null, ["A", "B"])).toBeNull();
  });
});
