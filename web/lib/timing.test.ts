import { describe, expect, it } from "vitest";
import { stepTimer } from "./timing";

describe("stepTimer", () => {
  it("logs each step with its own time and the running total when switched on", () => {
    const lines: string[] = [];
    const time = stepTimer("submitAnswer", true, (l: string) => lines.push(l));
    time("question");
    time("insert");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^\[timing\] submitAnswer question: \d+ ms \(total \d+ ms\)$/);
    expect(lines[1]).toMatch(/^\[timing\] submitAnswer insert: /);
  });

  it("is silent when switched off", () => {
    const lines: string[] = [];
    const time = stepTimer("submitAnswer", false, (l: string) => lines.push(l));
    time("question");
    expect(lines).toEqual([]);
  });
});
