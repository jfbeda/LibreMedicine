import { describe, expect, it } from "vitest";
import type { SubmissionInput } from "@/lib/submissions/build";
import {
  baseVersionOf,
  EDIT_CONFLICT_CODE,
  inputAsText,
  isEditConflict,
  NO_SUCH_FUNCTION,
  restoreCalls,
  saveCalls,
  trySaveCalls,
  type SaveCall,
} from "./conflict";

const save = { p_id: "q1", p_content: { id: "q1" }, p_summary: "Fixed a typo", p_source: "site" as const };

describe("baseVersionOf", () => {
  it("is the database version, or 0 for a file question never saved on the site", () => {
    const versions = new Map([["q1", 4]]);
    expect(baseVersionOf(versions, "q1")).toBe(4);
    expect(baseVersionOf(versions, "file-question")).toBe(0);
  });
});

describe("isEditConflict", () => {
  it("recognises only the conflict code", () => {
    expect(isEditConflict({ code: EDIT_CONFLICT_CODE, message: "Someone else saved" })).toBe(true);
    expect(isEditConflict({ code: "P0001", message: "Too many saves" })).toBe(false);
    expect(isEditConflict(null)).toBe(false);
  });
});

describe("saveCalls", () => {
  it("sends the base version first, then falls back to the call from before 0019", () => {
    expect(saveCalls(save, { baseVersion: 0 })).toEqual([{ ...save, p_base_version: 0 }, save]);
  });

  it("for a minor edit, falls back to a normal edit (before 0013) with a default summary", () => {
    const calls = saveCalls({ ...save, p_summary: "" }, { baseVersion: 3, minor: true, renames: [{ from: "a", to: "b" }] });
    expect(calls).toEqual([
      { ...save, p_summary: "", p_minor: true, p_renames: [{ from: "a", to: "b" }], p_base_version: 3 },
      { ...save, p_summary: "", p_minor: true, p_renames: [{ from: "a", to: "b" }] },
      { ...save, p_summary: "Minor edit" },
    ]);
  });

  it("without a base version, is the plain call", () => {
    expect(saveCalls(save)).toEqual([save]);
  });
});

describe("trySaveCalls", () => {
  const calls = saveCalls(save, { baseVersion: 2, minor: true, renames: [] });

  it("stops at the first call the database knows, even if it fails (a conflict is not retried)", async () => {
    const seen: SaveCall[] = [];
    const result = await trySaveCalls(calls, async (args) => {
      seen.push(args);
      return { data: null, error: { code: EDIT_CONFLICT_CODE } };
    });
    expect(seen).toHaveLength(1);
    expect(isEditConflict(result.error)).toBe(true);
  });

  it("moves on while the function with those arguments doesn't exist yet", async () => {
    const seen: SaveCall[] = [];
    const result = await trySaveCalls(calls, async (args) => {
      seen.push(args);
      return seen.length < 3 ? { data: null, error: { code: NO_SUCH_FUNCTION } } : { data: 7, error: null };
    });
    expect(seen.map((c) => "p_base_version" in c)).toEqual([true, false, false]);
    expect(result).toEqual({ data: 7, error: null });
  });
});

describe("inputAsText", () => {
  it("lists everything typed, with numbered options and the correct one marked", () => {
    const input = {
      tags: ["asthma", "paediatrics"],
      stem: "A 4-year-old has a wheeze.\n",
      options: { A: "Salbutamol", B: "Prednisolone", C: "", D: "Oxygen" },
      answer: "B",
      explanation: "\\correct is right.",
      references: [
        { title: "", publisher: "", year: "", url: "" },
        { title: "A guideline", publisher: "A publisher", year: "2024", url: "" },
      ],
    } as unknown as SubmissionInput;
    const text = inputAsText(input);
    expect(text).toContain("Tags: asthma, paediatrics");
    expect(text).toContain("A 4-year-old has a wheeze.\n\nOptions:");
    expect(text).toContain("1. Salbutamol\n2. Prednisolone  (correct)\n4. Oxygen");
    expect(text).toContain("Explanation:\n\\correct is right.");
    expect(text).toContain("References:\n- A guideline, A publisher, 2024");
    expect(text).not.toContain("3.");
  });
});

describe("restoreCalls", () => {
  const args = { p_id: "q1", p_version: 2, p_summary: "Restored" };
  const renames = [{ from: "Aspirin 300 mg", to: "Aspirin" }];

  it("tries renames (0020), then the base version (0019), then the summary (0015)", () => {
    expect(restoreCalls(args, { forAll: true, baseVersion: 5, renames })).toEqual([
      { ...args, p_base_version: 5, p_renames: renames },
      { ...args, p_base_version: 5 },
      args,
    ]);
  });

  it("leaves out the renames call when there are none", () => {
    expect(restoreCalls(args, { forAll: true, baseVersion: 5, renames: [] })).toEqual([{ ...args, p_base_version: 5 }, args]);
  });

  it("before 0015 (admins only), sends only the original two arguments", () => {
    expect(restoreCalls(args, { forAll: false, baseVersion: 5, renames })).toEqual([{ p_id: "q1", p_version: 2 }]);
  });
});
