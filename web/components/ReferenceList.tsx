import { referenceDetails, referenceLabel } from "@/lib/questions/references";
import type { Reference } from "@/lib/questions/types";

/**
 * A question's references, numbered "[1]", "[2]"… so \cite{n} in the text can point
 * at them (26.6; each item has the id reference-n): title (or link) as the text,
 * then "(publisher, year)" when known, and the sentence being cited, if given (41.5), quoted under it.
 */
export function ReferenceList({ references }: { references: Reference[] }) {
  return (
    <ol className="reference-list">
      {references.map((r, i) => {
        const label = referenceLabel(r);
        const details = referenceDetails(r);
        return (
          <li key={i} id={`reference-${i + 1}`}>
            <span className="reference-number">[{i + 1}]</span> {r.url ? <a href={r.url}>{label}</a> : label}
            {details && ` (${details})`}
            {r.quote && (
              <blockquote className="reference-quote">
                <span className="visually-hidden">Quoted from the source: </span>“{r.quote}”
              </blockquote>
            )}
          </li>
        );
      })}
    </ol>
  );
}
