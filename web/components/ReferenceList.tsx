import { pointId, referenceDetails, referenceLabel } from "@/lib/questions/references";
import type { Reference } from "@/lib/questions/types";

/**
 * A question's references, numbered "[1]", "[2]"… so \cite{n} in the text can point
 * at them (26.6; each item has the id reference-n): title (or link) as the text,
 * then "(publisher, year)" when known, and the sentence being cited, if given (41.5), quoted under it.
 * Then the reference's points, if any (47.1): "1.3.4" and what it says, each with an id
 * (reference-1-point-1) so a citation such as \cite[1.3.4]{1} links straight to it.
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
            {r.points && r.points.length > 0 && (
              <ul className="reference-points" aria-label={`Points cited from reference ${i + 1}`}>
                {r.points.map((p, k) => (
                  <li key={k} id={pointId(i + 1, k)}>
                    <span className="reference-point-label">{p.label}</span>{" "}
                    <span className="visually-hidden">quoted from the source: </span>
                    <span className="reference-point-text">“{p.text}”</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
