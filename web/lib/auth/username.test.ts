import { describe, expect, it } from "vitest";
import { parseUsername } from "./username";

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
