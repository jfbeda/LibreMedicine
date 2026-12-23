import { describe, expect, it } from "vitest";
import { parseScoreAnswer } from "./score-input";

describe("parseScoreAnswer", () => {
  it("reads whole numbers from 0 to max, ignoring spaces", () => {
    expect(parseScoreAnswer("0", 10)).toEqual({ value: 0 });
    expect(parseScoreAnswer(" 7 ", 10)).toEqual({ value: 7 });
    expect(parseScoreAnswer("10", 10)).toEqual({ value: 10 });
    expect(parseScoreAnswer("013", 13)).toEqual({ value: 13 });
  });

  it("asks for a score when the box is empty", () => {
    expect(parseScoreAnswer("  ", 10)).toEqual({ problem: "Type a score from 0 to 10." });
  });

  it("refuses anything that isn't a whole number", () => {
    for (const t of ["7.5", "-1", "seven", "7a", "1e1"]) {
      expect(parseScoreAnswer(t, 13)).toEqual({ problem: "Type a whole number from 0 to 13." });
    }
  });

  it("refuses scores above the maximum", () => {
    expect(parseScoreAnswer("11", 10)).toEqual({ problem: "The score can't be more than 10." });
  });
});
