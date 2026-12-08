import { describe, expect, it } from "vitest";
import { deleteAccountError, isDeleteConfirmed } from "./delete-account";

describe("isDeleteConfirmed", () => {
  it("accepts DELETE, ignoring spaces and letter case", () => {
    expect(isDeleteConfirmed("DELETE")).toBe(true);
    expect(isDeleteConfirmed("  Delete ")).toBe(true);
    expect(isDeleteConfirmed("delete")).toBe(true);
  });
  it("refuses anything else", () => {
    for (const typed of ["", " ", "DELET", "DELETE ME", "yes", "D E L E T E"]) {
      expect(isDeleteConfirmed(typed)).toBe(false);
    }
  });
});

describe("deleteAccountError", () => {
  it("says to email when the migration hasn't run", () => {
    expect(deleteAccountError({ code: "PGRST202" })).toMatch(/isn't switched on yet/);
    expect(deleteAccountError({ code: "42883" })).toMatch(/email us/);
  });
  it("explains the last-admin rule", () => {
    expect(deleteAccountError({ code: "P0001", message: "You are the only admin. Make someone…" })).toMatch(
      /only admin/,
    );
  });
  it("falls back to a general message without showing database text", () => {
    const message = deleteAccountError({ code: "XX000", message: "internal detail" });
    expect(message).toMatch(/couldn't be deleted/);
    expect(message).not.toMatch(/internal detail/);
  });
});
