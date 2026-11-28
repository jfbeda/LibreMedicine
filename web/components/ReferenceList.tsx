import { referenceDetails, referenceLabel } from "@/lib/questions/references";
import type { Reference } from "@/lib/questions/types";

/** A question's references: title (or link) as the text, then "(publisher, year)" when known. */
export function ReferenceList({ references }: { references: Reference[] }) {
  return (
    <ul className="reference-list">
      {references.map((r, i) => {
        const label = referenceLabel(r);
        const details = referenceDetails(r);
        return (
          <li key={i}>
            {r.url ? <a href={r.url}>{label}</a> : label}
            {details && ` (${details})`}
          </li>
        );
      })}
    </ul>
  );
}
