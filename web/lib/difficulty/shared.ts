/**
 * A value shared by every request on one server instance for a few minutes (task 23.1).
 * Used for the Elo difficulty replay, which reads every first attempt in the bank: it's
 * the same for everyone (pseudonymous totals only), so there's no need to redo it on
 * every answer. Concurrent callers share one load; a failed or incomplete load isn't kept.
 */
export function sharedFor<T>(ttlMs: number, load: () => Promise<{ value: T; keep: boolean }>) {
  let entry: { at: number; promise: Promise<{ value: T; keep: boolean }> } | null = null;
  return async function get(now = Date.now()): Promise<T> {
    if (!entry || now - entry.at >= ttlMs) {
      const promise = load();
      entry = { at: now, promise };
      promise.then(
        (r) => {
          if (!r.keep && entry?.promise === promise) entry = null;
        },
        () => {
          if (entry?.promise === promise) entry = null;
        },
      );
    }
    return (await entry.promise).value;
  };
}
