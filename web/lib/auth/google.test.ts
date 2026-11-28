import { describe, expect, it } from "vitest";
import { googleLoginEnabled } from "./google";

describe("googleLoginEnabled", () => {
  it("is off when the setting is unset or anything but true", () => {
    for (const v of [undefined, "", "false", "1", "yes", "no"]) expect(googleLoginEnabled(v)).toBe(false);
  });

  it("is on when the setting is true", () => {
    for (const v of ["true", "TRUE", " true "]) expect(googleLoginEnabled(v)).toBe(true);
  });
});
