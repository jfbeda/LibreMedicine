/** Seeded randomness for the practice tools (43.1 to 43.3), so cases can be tested and replayed. */

/** A small seeded random number generator (mulberry32): numbers from 0 up to (not including) 1. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number from lo up to hi. */
export function between(r: () => number, lo: number, hi: number): number {
  return lo + (hi - lo) * r();
}

/** A whole number from lo to hi, both included. */
export function wholeBetween(r: () => number, lo: number, hi: number): number {
  return lo + Math.floor(r() * (hi - lo + 1));
}

/** One item of a list. */
export function pick<T>(r: () => number, list: readonly T[]): T {
  return list[Math.floor(r() * list.length)];
}

/** A shuffled copy of a list. */
export function shuffled<T>(r: () => number, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A fresh seed for a new case in the browser. */
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);
