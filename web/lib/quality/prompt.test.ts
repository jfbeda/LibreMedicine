import { describe, expect, it } from "vitest";
import { parseRating, RATING_PROMPT_CHANCE, shouldAskForRating } from "./prompt";

describe("shouldAskForRating", () => {
  it("never asks again once rated", () => {
    expect(shouldAskForRating(true, 0)).toBe(false);
  });

  it("asks on a low roll and not on a high one", () => {
    expect(shouldAskForRating(false, 0)).toBe(true);
    expect(shouldAskForRating(false, RATING_PROMPT_CHANCE)).toBe(false);
    expect(shouldAskForRating(false, 0.99)).toBe(false);
  });
});

describe("parseRating", () => {
  it("accepts 1-5 stars and boolean flags", () => {
    expect(parseRating({ stars: 4, unclear: true })).toEqual({ stars: 4, unclear: true, unhelpfulExplanation: false });
    expect(parseRating({ stars: "5" })).toEqual({ stars: 5, unclear: false, unhelpfulExplanation: false });
  });

  it.each([0, 6, 2.5, "x", null, undefined])("rejects stars %j", (stars) => {
    expect(parseRating({ stars })).toBeNull();
  });

  it("treats non-boolean flags as false", () => {
    expect(parseRating({ stars: 3, unclear: "yes" })?.unclear).toBe(false);
  });
});
