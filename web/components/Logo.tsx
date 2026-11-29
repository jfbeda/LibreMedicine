/**
 * The LibreMedicine mark (task 23.4): a joined "LM" monogram. One stroke runs down the
 * L, along its foot and up into the M. Colours follow the theme tokens. The same
 * drawing, with fixed colours, is the favicon in app/icon.svg; the other variants are
 * in docs/design/logo-variants.md.
 */
export const LOGO_PATH = "M6.5 7.5V24.5H13V7.5L19.5 16.5L26 7.5V24.5";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" className="logo-tile" />
      <path
        d={LOGO_PATH}
        className="logo-ink"
        fill="none"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
