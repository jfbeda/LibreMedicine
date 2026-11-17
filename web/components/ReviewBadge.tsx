/** Review status tag. The word carries the meaning; colour is only extra. */
export function ReviewBadge({ reviewed }: { reviewed: boolean }) {
  return reviewed ? (
    <span className="badge badge-reviewed">
      <span aria-hidden="true">✓ </span>Reviewed
    </span>
  ) : (
    <span className="badge badge-unreviewed">Not reviewed</span>
  );
}
