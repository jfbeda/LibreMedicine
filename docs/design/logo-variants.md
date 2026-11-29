# LibreMedicine logo: "LM" monogram variants (task 23.4)

The owner asked for a stylised, joined "LM" to replace the earlier mark. Three variants were drawn on the same 32 × 32 grid: a rounded tile in the site's accent colour, with the letters as white strokes (round ends and joins). Each also works in a single colour (strokes only, no tile). **A is in use** (the owner's choice, 29 Nov 2026, with the L's foot one unit longer than first drawn). To switch, replace the stroke path in `web/components/Logo.tsx` and `web/app/icon.svg` (and regenerate `web/app/apple-icon.png`, see below). `logo-preview.html` in this folder shows all three at several sizes; open it in a browser.

## A: the M's first stroke is the L's upright (in use)

An M with a foot at the bottom left, so its first stroke doubles as the L's upright. Drawn as one stroke from the end of the foot, so the L's corner has a round join. The foot runs to x = 15 (first drawn to 14).

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="8" fill="#0b5cad"/>
  <path d="M15 25H9V7L16 17L23 7V25" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

## B: the L's foot runs into the M

One continuous stroke: down the L, along its foot, and up into the M's first stroke. It reads clearly as "LM" at 16 px and is the most clearly joined of the three. (In use from 23.4 until the owner chose A.)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="8" fill="#0b5cad"/>
  <path d="M6.5 7.5V24.5H13V7.5L19.5 16.5L26 7.5V24.5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

## C: L and M side by side

The clearest letters, but they don't join, so it's a pair of initials rather than a monogram.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="8" fill="#0b5cad"/>
  <g fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 8V24H11"/>
    <path d="M14 24V8L20 17L26 8V24"/>
  </g>
</svg>
```

## The Apple touch icon

`web/app/apple-icon.png` is 180 × 180 px: the chosen mark on a square accent background with no rounded corners and no transparency (iOS rounds the corners itself), letters scaled to 82 % for the margin iOS expects. It was made by rendering the SVG in headless Chrome at 600 × 600 and scaling it down to 180 × 180 with `sips -z 180 180`.
