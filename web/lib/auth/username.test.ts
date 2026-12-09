import { describe, expect, it } from "vitest";
import { isUsernameTakenError, parseUsername } from "./username";

describe("parseUsername", () => {
  it("accepts ordinary names and tidies spaces", () => {
    expect(parseUsername("  Dr  Jo Smith ")).toEqual({ ok: true, username: "Dr Jo Smith" });
    expect(parseUsername("med_student-2027")).toEqual({ ok: true, username: "med_student-2027" });
    expect(parseUsername("Zoë")).toEqual({ ok: true, username: "Zoë" });
  });

  it.each(["a", "x".repeat(41), "<script>", "name@email.com", "Anonymous", "anonymous"])("rejects %j", (name) => {
    expect(parseUsername(name).ok).toBe(false);
  });
});

describe("isUsernameTakenError (33.6)", () => {
  it("recognises the unique index refusal and nothing else", () => {
    expect(isUsernameTakenError({ code: "23505" })).toBe(true);
    expect(isUsernameTakenError({ code: "LMSUS" })).toBe(false);
    expect(isUsernameTakenError(null)).toBe(false);
  });
});
