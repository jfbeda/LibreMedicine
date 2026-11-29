/**
 * Step timings for slow paths (task 23.1). Off unless LM_TIMINGS=1 is set (locally in
 * web/.env.local, or on Vercel for a short check), so normal logs stay quiet.
 *
 *   const time = stepTimer("submitAnswer");
 *   ...; time("insert");   // logs "[timing] submitAnswer insert: 84 ms (total 120 ms)"
 */
export function stepTimer(label: string, enabled = process.env.LM_TIMINGS === "1", log = console.log) {
  const start = performance.now();
  let last = start;
  return (step: string) => {
    if (!enabled) return;
    const now = performance.now();
    log(`[timing] ${label} ${step}: ${Math.round(now - last)} ms (total ${Math.round(now - start)} ms)`);
    last = now;
  };
}
