/** Review status label. Uses an icon and words, never colour alone (design notes). */
export function ReviewBadge({ reviewed }: { reviewed: boolean }) {
  return reviewed ? (
    <span className="badge badge-reviewed">
      <span aria-hidden="true">✓ </span>Reviewed
    </span>
  ) : (
    <span className="badge badge-unreviewed">
      <span aria-hidden="true">⚠ </span>Unreviewed draft
    </span>
  );
}
