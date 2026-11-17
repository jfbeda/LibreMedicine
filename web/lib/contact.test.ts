import { afterEach, describe, expect, it } from "vitest";
import { getContactEmail } from "./contact";

const original = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
afterEach(() => {
  process.env.NEXT_PUBLIC_CONTACT_EMAIL = original;
});

describe("getContactEmail", () => {
  it("returns a real address", () => {
    process.env.NEXT_PUBLIC_CONTACT_EMAIL = " hello@libremedicine.org ";
    expect(getContactEmail()).toBe("hello@libremedicine.org");
  });

  it.each([undefined, "", "not-an-email", "you@example.com"])("treats %j as not set", (value) => {
    process.env.NEXT_PUBLIC_CONTACT_EMAIL = value;
    expect(getContactEmail()).toBeNull();
  });
});
