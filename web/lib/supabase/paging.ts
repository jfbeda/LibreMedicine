/**
 * Reads every row of a query in pages (task 23.5). Supabase's API returns at most its
 * "Max rows" setting per request (1,000 by default), and that applies to functions
 * that return rows as well as to tables, so one request can silently miss rows.
 *
 * `fetchPage(from, to)` should run the query with `.range(from, to)` and a stable
 * order. Paging moves on by however many rows came back and stops at an empty page,
 * so it's right even if the project's cap is smaller than `pageSize`.
 */
export async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  { pageSize = 1000, maxPages = 1000 }: { pageSize?: number; maxPages?: number } = {},
): Promise<{ data: T[] | null; error: unknown }> {
  const all: T[] = [];
  for (let page = 0; page < maxPages; page++) {
    const { data, error } = await fetchPage(all.length, all.length + pageSize - 1);
    if (error || !data) return { data: null, error: error ?? new Error("No data") };
    if (data.length === 0) return { data: all, error: null };
    all.push(...data);
  }
  return { data: null, error: new Error(`More than ${maxPages} pages`) };
}
