import { describe, expect, it } from "vitest";
import { parseConfirmParams } from "./confirm";
import { START_PATH } from "./routes";

const parse = (query: string) => parseConfirmParams(new URLSearchParams(query));

describe("parseConfirmParams", () => {
  it("accepts a complete email link and defaults next to the start page", () => {
    expect(parse("token_hash=abc&type=email")).toEqual({ tokenHash: "abc", type: "email", next: START_PATH });
  });

  it("keeps a safe next path", () => {
    expect(parse("token_hash=abc&type=signup&next=/topics/renal")?.next).toBe("/topics/renal");
  });

  it("replaces an unsafe next path with /", () => {
    expect(parse("token_hash=abc&type=email&next=//evil.com")?.next).toBe("/");
  });

  it.each(["type=email", "token_hash=abc", "token_hash=&type=email", "token_hash=abc&type=sms", ""])(
    "rejects %j",
    (query) => {
      expect(parse(query)).toBeNull();
    },
  );
});
