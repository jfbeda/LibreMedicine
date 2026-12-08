import { describe, expect, it } from "vitest";
import { bankProgress, bankProgressText } from "./bank";

const bank = Array.from({ length: 33 }, (_, i) => `q-${i}`);

describe("bankProgress", () => {
  it("counts distinct answered questions in the bank", () => {
    const answered = new Set(bank.slice(0, 12));
    expect(bankProgress(answered, bank)).toEqual({ answered: 12, total: 33, percent: 36 });
  });

  it("is zero when nothing is answered", () => {
    expect(bankProgress(new Set(), bank)).toEqual({ answered: 0, total: 33, percent: 0 });
  });

  it("is 100% only when everything is answered", () => {
    expect(bankProgress(new Set(bank), bank)).toEqual({ answered: 33, total: 33, percent: 100 });
    const many = Array.from({ length: 300 }, (_, i) => `q-${i}`);
    expect(bankProgress(new Set(many.slice(0, 299)), many).percent).toBe(99);
    expect(bankProgress(new Set(many.slice(0, 1)), many).percent).toBe(1);
  });

  it("leaves out answered questions that are no longer in the bank", () => {
    const answered = new Set(["q-0", "q-1", "hidden-1", "deleted-2"]);
    expect(bankProgress(answered, bank)).toEqual({ answered: 2, total: 33, percent: 6 });
  });

  it("copes with an empty bank and repeated ids", () => {
    expect(bankProgress(new Set(["q-0"]), [])).toEqual({ answered: 0, total: 0, percent: 0 });
    expect(bankProgress(new Set(["a"]), ["a", "a", "b"])).toEqual({ answered: 1, total: 2, percent: 50 });
  });
});

describe("bankProgressText", () => {
  it("reads naturally", () => {
    expect(bankProgressText({ answered: 12, total: 33, percent: 36 })).toBe("You've answered 12 of 33 questions (36%)");
    expect(bankProgressText({ answered: 0, total: 1, percent: 0 })).toBe("You've answered 0 of 1 question (0%)");
  });
});
