import { describe, expect, it } from "vitest";
import { letterRange, shortcutFor, type KeyInput, type PlayerState } from "./shortcuts";

const body = { tag: "BODY" };
const choosing: PlayerState = { revealed: false, letters: ["A", "B", "C", "D", "E"], selected: null, pending: false };
const key = (k: string, extra: Partial<KeyInput> = {}): KeyInput => ({ key: k, target: body, ...extra });

describe("keyboard shortcuts (25.4)", () => {
  it("A to E pick an answer, in either case, only for options on screen", () => {
    expect(shortcutFor(key("b"), choosing)).toEqual({ type: "select", letter: "B" });
    expect(shortcutFor(key("E"), choosing)).toEqual({ type: "select", letter: "E" });
    expect(shortcutFor(key("e"), { ...choosing, letters: ["A", "B", "C", "D"] })).toBeNull();
    expect(shortcutFor(key("f"), choosing)).toBeNull();
    expect(shortcutFor(key("1"), choosing)).toBeNull();
  });

  it("Enter or Space submits once an answer is chosen", () => {
    expect(shortcutFor(key("Enter"), choosing)).toBeNull();
    const chosen = { ...choosing, selected: "C" as const };
    expect(shortcutFor(key("Enter"), chosen)).toEqual({ type: "submit" });
    expect(shortcutFor(key(" "), chosen)).toEqual({ type: "submit" });
    // Also from the focused answer option (where the letter key put the focus).
    expect(shortcutFor(key(" ", { target: { tag: "INPUT", type: "radio", name: "answer" } }), chosen)).toEqual({
      type: "submit",
    });
  });

  it("does nothing while the answer is being checked", () => {
    const pending = { ...choosing, selected: "C" as const, pending: true };
    expect(shortcutFor(key("Enter"), pending)).toBeNull();
    expect(shortcutFor(key("a"), pending)).toBeNull();
  });

  it("after the answer, Enter or Space goes on, and letters do nothing", () => {
    const revealed = { ...choosing, revealed: true, selected: "C" as const };
    expect(shortcutFor(key("Enter"), revealed)).toEqual({ type: "next" });
    expect(shortcutFor(key(" "), revealed)).toEqual({ type: "next" });
    expect(shortcutFor(key("a"), revealed)).toBeNull();
  });

  it("ignores keys with Ctrl, Cmd or Alt held", () => {
    for (const mod of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      expect(shortcutFor(key("a", mod), choosing)).toBeNull();
      expect(shortcutFor(key("Enter", mod), { ...choosing, selected: "A" })).toBeNull();
    }
  });

  it("ignores keys while typing: text fields, text areas, selects, editable text", () => {
    for (const target of [
      { tag: "INPUT", type: "text" },
      { tag: "INPUT", type: "search" },
      { tag: "INPUT" },
      { tag: "TEXTAREA" },
      { tag: "SELECT" },
      { tag: "DIV", isContentEditable: true },
    ]) {
      expect(shortcutFor(key("a", { target }), choosing), JSON.stringify(target)).toBeNull();
      expect(shortcutFor(key("Enter", { target }), { ...choosing, revealed: true })).toBeNull();
    }
  });

  it("leaves Enter and Space to a focused button, link or other control, so nothing fires twice", () => {
    const revealed = { ...choosing, revealed: true };
    for (const target of [
      { tag: "BUTTON" },
      { tag: "A" },
      { tag: "SUMMARY" },
      { tag: "INPUT", type: "radio", name: "rating" }, // the star rating after answering
      { tag: "INPUT", type: "checkbox", name: "reason" },
      { tag: "INPUT", type: "submit" },
    ]) {
      expect(shortcutFor(key("Enter", { target }), revealed), JSON.stringify(target)).toBeNull();
      expect(shortcutFor(key(" ", { target }), { ...choosing, selected: "A" })).toBeNull();
    }
  });

  it("describes the letters for the hint", () => {
    expect(letterRange(["A", "B", "C", "D", "E"])).toBe("A–E");
    expect(letterRange(["A", "B", "C", "D"])).toBe("A–D");
    expect(letterRange([])).toBe("");
  });
});
