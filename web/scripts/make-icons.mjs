#!/usr/bin/env node
/**
 * Makes the PNG icons for the web app manifest (28.2) from the logo drawing in
 * app/icon.svg. Run it again only when the logo changes:  node scripts/make-icons.mjs
 *
 * Uses sharp, which comes with Next.js (an optional dependency it installs for image
 * resizing), so nothing new is added to package.json. The PNGs are committed.
 *
 * - icon-192.png, icon-512.png: the logo as it is (rounded square, clear corners).
 * - icon-maskable-512.png: a full blue square with the monogram shrunk into the middle,
 *   so Android can cut it into a circle or squircle without clipping the letters
 *   (the "safe zone" is a centred circle 80% of the width across).
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const WEB = path.resolve(import.meta.dirname, "..");
const BLUE = "#0b5cad";
const MONOGRAM =
  '<path d="M15 25H9V7L16 17L23 7V25" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';

/** Full-bleed square, monogram scaled about the centre. Shared with mobile/assets (29.3). */
export function squareSvg(scale) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="${BLUE}"/>
  <g transform="translate(16 16) scale(${scale}) translate(-16 -16)">${MONOGRAM}</g>
</svg>`;
}

async function png(svg, size, file) {
  const out = path.join(WEB, "public", file);
  await writeFile(out, await sharp(Buffer.from(svg), { density: 72 * (size / 32) }).resize(size, size).png().toBuffer());
  console.log(`wrote public/${file}`);
}

const logo = await readFile(path.join(WEB, "app", "icon.svg"), "utf8");
await png(logo, 192, "icon-192.png");
await png(logo, 512, "icon-512.png");
await png(squareSvg(0.75), 512, "icon-maskable-512.png");
