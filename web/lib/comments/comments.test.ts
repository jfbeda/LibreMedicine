import { describe, expect, it } from "vitest";
import { commentErrorMessage, commentsButtonLabel, parseComment, toQuestionComment } from "./comments";

describe("parseComment", () => {
  it("trims the comment", () => {
    expect(parseComment("  Good question.\n")).toEqual({ ok: true, body: "Good question." });
  });

  it("refuses an empty comment", () => {
    expect(parseComment("   ")).toEqual({ ok: false, error: "Write your comment first." });
  });

  it("refuses a comment over 2000 characters", () => {
    expect(parseComment("a".repeat(2001)).ok).toBe(false);
    expect(parseComment("a".repeat(2000)).ok).toBe(true);
  });
});

describe("commentsButtonLabel", () => {
  it("asks for the first comment when there are none", () => {
    expect(commentsButtonLabel(0)).toBe("Add a comment");
  });

  it("offers to view them otherwise, with the count", () => {
    expect(commentsButtonLabel(1)).toBe("View comments (1)");
    expect(commentsButtonLabel(12)).toBe("View comments (12)");
  });
});

describe("toQuestionComment", () => {
  it("renames the database's columns", () => {
    expect(
      toQuestionComment({
        id: 4,
        body: "Hi",
        created_at: "2026-12-09T10:00:00Z",
        author_name: "jack_beda",
        mine: true,
        can_delete: true,
      }),
    ).toEqual({ id: 4, body: "Hi", createdAt: "2026-12-09T10:00:00Z", authorName: "jack_beda", mine: true, canDelete: true });
  });
});

describe("commentErrorMessage", () => {
  it("passes on the database's own messages", () => {
    expect(commentErrorMessage({ message: "That question no longer exists." }, "x")).toBe("That question no longer exists.");
  });

  it("hides anything else", () => {
    expect(commentErrorMessage({ message: "relation does not exist" }, "Try again.")).toBe("Try again.");
    expect(commentErrorMessage(null, "Try again.")).toBe("Try again.");
  });
});
