import type { FieldChange } from "@/lib/questions/diff";

/**
 * What changed in a version (39.8): each changed part, with removed words struck through
 * and added words underlined (not colour alone), and the words "removed" and "added"
 * for screen readers, which don't announce <del> and <ins> by default.
 */
export function VersionChanges({ changes }: { changes: FieldChange[] }) {
  if (changes.length === 0) return <p className="small muted">No changes to the question&apos;s content.</p>;
  return (
    <dl className="version-changes small">
      {changes.map((c) => (
        <div key={c.label}>
          <dt>{c.label}</dt>
          <dd>
            {c.segments.map((s, i) =>
              s.kind === "same" ? (
                <span key={i}>{s.text}</span>
              ) : s.kind === "removed" ? (
                <del key={i}>
                  <span className="visually-hidden">[removed: </span>
                  {s.text}
                  <span className="visually-hidden">]</span>
                </del>
              ) : (
                <ins key={i}>
                  <span className="visually-hidden">[added: </span>
                  {s.text}
                  <span className="visually-hidden">]</span>
                </ins>
              ),
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
