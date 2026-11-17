import { describe, expect, it } from "vitest";
import { ASSIGNABLE_ROLES, canChangeRole } from "./rules";

describe("canChangeRole", () => {
  it("allows admins to set any valid role on others", () => {
    expect(canChangeRole({ actorId: "a", targetId: "b", targetRole: "admin" })).toBeNull();
  });

  it("stops admins demoting themselves", () => {
    expect(canChangeRole({ actorId: "a", targetId: "a", targetRole: "user" })).toMatch(/own admin/);
    expect(canChangeRole({ actorId: "a", targetId: "a", targetRole: "admin" })).toBeNull();
  });

  it("rejects unknown roles", () => {
    expect(canChangeRole({ actorId: "a", targetId: "b", targetRole: "superuser" })).toMatch(/valid role/);
  });

  it("offers only user and admin in the app", () => {
    expect(ASSIGNABLE_ROLES).toEqual(["user", "admin"]);
  });
});
