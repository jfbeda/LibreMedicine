import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Question } from "@/lib/questions/types";

const createClient = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient }));

const question = {
  id: "cardio-001",
  stem: "Stem",
  options: { A: "One", B: "Two", C: "Three" },
  answer: "B",
  explanation: "Because \\correct.",
  references: [],
  tags: ["cardiovascular"],
  difficulty_estimate: 3,
} as unknown as Question;
vi.mock("@/lib/questions/data", () => ({
  getListedQuestions: async () => ({ questions: [question] }),
}));

const { checkTryAnswer } = await import("./actions");

describe("checkTryAnswer", () => {
  beforeEach(() => createClient.mockClear());

  it("marks a right and a wrong answer, with the explanation", async () => {
    const right = await checkTryAnswer("cardio-001", "B");
    expect(right).toMatchObject({ ok: true, saved: false, reveal: { correct: true, chosen: "B", answer: "B" } });
    const wrong = await checkTryAnswer("cardio-001", "A");
    expect(wrong).toMatchObject({ ok: true, reveal: { correct: false, chosen: "A", answer: "B" } });
  });

  it("refuses options and questions that don't exist", async () => {
    expect((await checkTryAnswer("cardio-001", "E")).ok).toBe(false);
    expect((await checkTryAnswer("hidden-or-deleted", "A")).ok).toBe(false);
  });

  it("never opens a database session, so nothing can be saved", async () => {
    await checkTryAnswer("cardio-001", "B");
    await checkTryAnswer("cardio-001", "A");
    expect(createClient).not.toHaveBeenCalled();
  });
});
