/**
 * Renders plain text from a question file: blank lines separate paragraphs.
 * With `optionLines`, a line starting "A:" to "E:" or "Answer A" to "Answer E"
 * also starts a new paragraph, so each option's explanation shows on its own.
 */
export function Paragraphs({ text, optionLines = false }: { text: string; optionLines?: boolean }) {
  const prepared = optionLines ? text.replace(/\n(\s*(?:[A-E]:|Answer [A-E]\b))/g, "\n\n$1") : text;
  const paragraphs = prepared
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  return (
    <>
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </>
  );
}
