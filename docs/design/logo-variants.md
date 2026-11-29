# LibreMedicine logo: "LM" monogram variants (task 23.4)

The owner asked for a stylised, joined "LM" to replace the earlier mark. Three variants were drawn on the same 32 × 32 grid: a rounded tile in the site's accent colour, with the letters as white strokes (round ends and joins). Each also works in a single colour (strokes only, no tile). **B is in use.** To switch, replace the stroke paths in `web/components/Logo.tsx` and `web/app/icon.svg` (and regenerate `web/app/apple-icon.png`, see below).

## B: the L's foot runs into the M (in use)

One continuous stroke: down the L, along its foot, and up into the M's first stroke. It reads clearly as "LM" at 16 px and is the most clearly joined of the three.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="8" fill="#0b5cad"/>
  <path d="M6.5 7.5V24.5H13V7.5L19.5 16.5L26 7.5V24.5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

## A: the M's first stroke is the L's upright

An M with a short foot added at the bottom left. Compact, but at small sizes it reads mostly as "M".

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="8" fill="#0b5cad"/>
  <g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 25V7L16 17L23 7V25"/>
    <path d="M9 25H14"/>
  </g>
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

`web/app/apple-icon.png` is 180 × 180 px: the chosen mark on a square accent background with no rounded corners and no transparency (iOS rounds the corners itself). It was made by rendering the SVG in headless Chrome at that size.
