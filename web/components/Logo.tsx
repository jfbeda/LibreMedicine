/**
 * The LibreMedicine mark (task 23.4, variant A chosen by the owner): a joined "LM"
 * monogram. The M's first stroke is also the L's upright, with the L's foot at the
 * bottom left, drawn as one stroke from the end of the foot. Colours follow the theme
 * tokens. The same drawing, with fixed colours, is the favicon in app/icon.svg; the
 * other variants are in docs/design/logo-variants.md.
 */
export const LOGO_PATH = "M15 25H9V7L16 17L23 7V25";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" className="logo-tile" />
      <path
        d={LOGO_PATH}
        className="logo-ink"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
