import { describe, expect, it } from "vitest";
import { fetchAllPages } from "./paging";

/** A fake API over `rows` that, like Supabase, never returns more than `cap` rows per request. */
function fakeApi<T>(rows: T[], cap = 1000) {
  const calls: [number, number][] = [];
  const fetchPage = async (from: number, to: number) => {
    calls.push([from, to]);
    return { data: rows.slice(from, Math.min(to + 1, from + cap)), error: null };
  };
  return { fetchPage, calls };
}

describe("fetchAllPages (23.5)", () => {
  it("reads all 2,345 rows through a 1,000-row cap", async () => {
    const rows = Array.from({ length: 2345 }, (_, i) => i);
    const api = fakeApi(rows);
    const { data, error } = await fetchAllPages(api.fetchPage);
    expect(error).toBeNull();
    expect(data).toEqual(rows);
    expect(api.calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
      [2345, 3344],
    ]);
  });

  it("is still complete when the project's cap is smaller than the page size", async () => {
    const rows = Array.from({ length: 1201 }, (_, i) => i);
    const { data } = await fetchAllPages(fakeApi(rows, 500).fetchPage);
    expect(data).toHaveLength(1201);
    expect(data).toEqual(rows);
  });

  it("handles exactly one full page, and no rows", async () => {
    expect((await fetchAllPages(fakeApi(Array.from({ length: 1000 }, (_, i) => i)).fetchPage)).data).toHaveLength(1000);
    expect((await fetchAllPages(fakeApi([]).fetchPage)).data).toEqual([]);
  });

  it("reports an error from any page instead of returning part of the rows", async () => {
    let n = 0;
    const result = await fetchAllPages(async (from, to) =>
      ++n === 2 ? { data: null, error: { message: "boom" } } : { data: Array.from({ length: to - from + 1 }, () => 1), error: null },
    );
    expect(result).toEqual({ data: null, error: { message: "boom" } });
  });
});
