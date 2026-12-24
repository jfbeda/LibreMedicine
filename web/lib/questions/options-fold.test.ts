import { describe, expect, it } from "vitest";
import { HIDE_OPTIONS_KEY, HIDE_OPTIONS_SCRIPT } from "./options-fold";

describe("the early hide-options script (53.1)", () => {
  function run(stored: string | null, throws = false) {
    const root = { dataset: {} as Record<string, string> };
    const storage = {
      getItem: (key: string) => {
        if (throws) throw new Error("blocked");
        return key === HIDE_OPTIONS_KEY ? stored : null;
      },
    };
    new Function("localStorage", "document", HIDE_OPTIONS_SCRIPT)(storage, { documentElement: root });
    return root.dataset.hideOptions;
  }

  it("marks the page only when the setting is on", () => {
    expect(run("on")).toBe("on");
    expect(run(null)).toBeUndefined();
    expect(run("off")).toBeUndefined();
  });

  it("does nothing if storage is blocked", () => {
    expect(run("on", true)).toBeUndefined();
  });
});
