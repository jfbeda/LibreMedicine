import { describe, expect, it } from "vitest";
import { isSuspendedError, SUSPENDED_MESSAGE, suspendedOr, suspendProblem } from "./suspension";

describe("isSuspendedError", () => {
  it("recognises the database's suspension code", () => {
    expect(isSuspendedError({ code: "LMSUS" })).toBe(true);
  });

  it.each([null, undefined, {}, { code: null }, { code: "42501" }, { code: "lmsus" }])("is false for %j", (error) => {
    expect(isSuspendedError(error)).toBe(false);
  });
});

describe("suspendedOr", () => {
  it("explains a suspension", () => {
    expect(suspendedOr({ code: "LMSUS" }, "fallback")).toBe(SUSPENDED_MESSAGE);
  });

  it("keeps the fallback for other errors", () => {
    expect(suspendedOr({ code: "23505" }, "fallback")).toBe("fallback");
    expect(suspendedOr(null, "fallback")).toBe("fallback");
  });
});

describe("suspendProblem", () => {
  const base = { actorId: "admin-1", targetId: "user-2", targetRole: "user", suspend: true };

  it("allows suspending an ordinary user", () => {
    expect(suspendProblem(base)).toBeNull();
  });

  it("refuses suspending yourself", () => {
    expect(suspendProblem({ ...base, targetId: "admin-1" })).toMatch(/yourself/);
  });

  it("refuses suspending an admin", () => {
    expect(suspendProblem({ ...base, targetRole: "admin" })).toMatch(/Admins can't be suspended/);
  });

  it("allows unsuspending anyone", () => {
    expect(suspendProblem({ ...base, suspend: false, targetRole: "admin" })).toBeNull();
    expect(suspendProblem({ ...base, suspend: false, targetId: "admin-1" })).toBeNull();
  });

  it("needs a person", () => {
    expect(suspendProblem({ ...base, targetId: "" })).toMatch(/wasn't found/);
  });
});
