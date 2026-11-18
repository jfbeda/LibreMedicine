/**
 * The LibreMedicine mark: a Rod of Asclepius whose staff bends into an "L" for Libre,
 * with the snake coiled in front of it. Colours follow the theme tokens.
 * The same drawing, with fixed colours, is the favicon in app/icon.svg.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  const snake = "M17 20.5C13 21.5 8.6 19.5 8.6 17.2S16.6 14 16.6 11.8S10 8.6 15.6 6.8";
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" className="logo-tile" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.5 5.5V25.5H23.5" className="logo-ink" strokeWidth="3.2" />
        <path d={snake} className="logo-gap" strokeWidth="4" />
        <path d={snake} className="logo-ink" strokeWidth="2" />
      </g>
      <ellipse cx="16.2" cy="6.6" rx="1.8" ry="1.4" className="logo-head" />
    </svg>
  );
}
