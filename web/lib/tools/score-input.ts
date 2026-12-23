/**
 * Reading a typed score in the practice tools (44.1): a whole number from 0 to max.
 * Returns the number, or a message to show beside the box.
 */
export type ScoreAnswer = { value: number } | { problem: string };

export function parseScoreAnswer(text: string, max: number): ScoreAnswer {
  const t = text.trim();
  if (t === "") return { problem: `Type a score from 0 to ${max}.` };
  if (!/^\d+$/.test(t)) return { problem: `Type a whole number from 0 to ${max}.` };
  const value = Number(t);
  if (value > max) return { problem: `The score can't be more than ${max}.` };
  return { value };
}
