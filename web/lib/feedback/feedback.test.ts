import { describe, expect, it } from "vitest";
import { feedbackKindLabel, feedbackLinkLabel, MAX_FEEDBACK_LENGTH, parseFeedback } from "./feedback";

describe("parseFeedback", () => {
  it("accepts feedback and tidies it", () => {
    expect(parseFeedback({ kind: "feature", message: "  Dark mode please  " }, true)).toEqual({
      ok: true,
      feedback: { kind: "feature", message: "Dark mode please", replyEmail: null },
    });
  });

  it("keeps a reply address only for logged-out senders", () => {
    const raw = { kind: "problem", message: "Broken link", replyEmail: " me@example.org " };
    expect(parseFeedback(raw, false)).toMatchObject({ ok: true, feedback: { replyEmail: "me@example.org" } });
    expect(parseFeedback(raw, true)).toMatchObject({ ok: true, feedback: { replyEmail: null } });
    expect(parseFeedback({ ...raw, replyEmail: "" }, false)).toMatchObject({ ok: true, feedback: { replyEmail: null } });
  });

  it.each([
    [{ kind: "complaint", message: "x" }, /kind/],
    [{ kind: undefined, message: "x" }, /kind/],
    [{ kind: "other", message: "   " }, /Write your feedback/],
    [{ kind: "other", message: 42 }, /Write your feedback/],
    [{ kind: "other", message: "x".repeat(MAX_FEEDBACK_LENGTH + 1) }, /under 2000/],
    [{ kind: "other", message: "x", replyEmail: "not-an-email" }, /email address/],
    [{ kind: "other", message: "x", replyEmail: `${"a".repeat(250)}@b.co` }, /email address/],
  ])("rejects %j", (raw, error) => {
    const result = parseFeedback(raw, false);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join(" ")).toMatch(error);
  });

  it("allows exactly the maximum length", () => {
    expect(parseFeedback({ kind: "other", message: "x".repeat(MAX_FEEDBACK_LENGTH) }, true).ok).toBe(true);
  });
});

describe("feedbackLinkLabel", () => {
  it("shows how many aren't done, with an accessible name", () => {
    expect(feedbackLinkLabel(3)).toEqual({ label: "Feedback (3)", ariaLabel: "Feedback, 3 not done" });
    expect(feedbackLinkLabel(1)).toEqual({ label: "Feedback (1)", ariaLabel: "Feedback, 1 not done" });
  });

  it("is plain when nothing is waiting or the count is unknown", () => {
    expect(feedbackLinkLabel(0)).toEqual({ label: "Feedback" });
    expect(feedbackLinkLabel(null)).toEqual({ label: "Feedback" });
  });
});

describe("feedbackKindLabel", () => {
  it("names each kind", () => {
    expect(feedbackKindLabel("problem")).toBe("Something's wrong");
    expect(feedbackKindLabel("unknown")).toBe("unknown");
  });
});
