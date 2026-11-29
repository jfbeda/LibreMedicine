import { describe, expect, it } from "vitest";
import { sharedFor } from "./shared";

describe("sharedFor", () => {
  it("loads once within the time limit, and again after it", async () => {
    let loads = 0;
    const get = sharedFor(1000, async () => ({ value: ++loads, keep: true }));
    expect(await get(0)).toBe(1);
    expect(await get(999)).toBe(1);
    expect(await get(1000)).toBe(2);
  });

  it("shares one load between callers that arrive together", async () => {
    let loads = 0;
    const get = sharedFor(1000, async () => {
      loads++;
      await new Promise((r) => setTimeout(r, 5));
      return { value: "data", keep: true };
    });
    expect(await Promise.all([get(0), get(1), get(2)])).toEqual(["data", "data", "data"]);
    expect(loads).toBe(1);
  });

  it("doesn't keep an incomplete or failed load", async () => {
    let loads = 0;
    const get = sharedFor(1000, async () => {
      loads++;
      if (loads === 2) throw new Error("network");
      return { value: loads, keep: loads > 2 };
    });
    expect(await get(0)).toBe(1); // incomplete: not kept
    await new Promise((r) => setTimeout(r, 0));
    await expect(get(1)).rejects.toThrow("network"); // failed: not kept
    await new Promise((r) => setTimeout(r, 0));
    expect(await get(2)).toBe(3);
    expect(await get(3)).toBe(3);
  });
});
