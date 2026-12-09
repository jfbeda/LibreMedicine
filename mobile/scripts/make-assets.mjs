#!/usr/bin/env node
/**
 * Draws the source art for the app icon and splash screen (29.3) into mobile/assets/,
 * from the same "LM" monogram as the website (web/app/icon.svg, components/Logo.tsx).
 * Run it again only if the logo changes:  npm run assets:source
 *
 * Then `npm run assets` (@capacitor/assets) turns these into every size Android and iOS
 * need, inside android/ and ios/ (once those exist, tasks 30.1 and 31.1).
 *
 * The files follow @capacitor/assets' names:
 * - icon-only.png        1024 px, full blue square (iOS adds its own rounded corners and
 *                        refuses transparency)
 * - icon-foreground.png  1024 px, the white monogram on transparent, inside Android's
 *                        adaptive-icon safe circle
 * - icon-background.png  1024 px, plain blue (Android puts the foreground on it)
 * - splash.png / splash-dark.png  2732 px, the logo tile centred on the page colour,
 *                        in the website's light and dark colours
 *
 * It also draws the store images (30.4) into docs/store/images/:
 * - play-icon-512.png       Google Play's 512 px icon (a full square; Play rounds it)
 * - play-feature-1024x500.png  Google Play's feature graphic: logo and name
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const OUT = path.resolve(import.meta.dirname, "..", "assets");
const STORE = path.resolve(import.meta.dirname, "..", "..", "docs", "store", "images");
const MONOGRAM_PATH = "M15 25H9V7L16 17L23 7V25";
const LIGHT = { page: "#ffffff", tile: "#0b5cad", ink: "#ffffff" };
const DARK = { page: "#121212", tile: "#7db8f5", ink: "#0d1b2a" };

/** The monogram scaled about the centre of a 32-unit square. */
function monogram(scale, ink) {
  return `<g transform="translate(16 16) scale(${scale}) translate(-16 -16)">
    <path d="${MONOGRAM_PATH}" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function svg(body, background) {
  const fill = background ? `<rect width="32" height="32" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${fill}${body}</svg>`;
}

/** The rounded logo tile, `size` units across, centred, on the page colour. */
function splash({ page, tile, ink }, size = 6) {
  const offset = 16 - size / 2;
  return svg(
    `<g transform="translate(${offset} ${offset}) scale(${size / 32})">
      <rect width="32" height="32" rx="8" fill="${tile}"/>${monogram(1, ink)}
    </g>`,
    page,
  );
}

async function png(source, size, name, dir = OUT) {
  const buffer = await sharp(Buffer.from(source), { density: 72 * (size / 32) })
    .resize(size, size)
    .png()
    .toBuffer();
  await writeFile(path.join(dir, name), buffer);
  console.log(`wrote ${path.relative(path.resolve(OUT, "..", ".."), path.join(dir, name))}`);
}

/** Google Play's feature graphic: the logo tile and the name on the accent blue. */
async function featureGraphic(name) {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <rect width="1024" height="500" fill="${LIGHT.tile}"/>
  <g transform="translate(120 150) scale(6.25)">
    <rect width="32" height="32" rx="8" fill="#ffffff"/>${monogram(1, LIGHT.tile)}
  </g>
  <text x="360" y="245" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="76" font-weight="800" fill="#ffffff" letter-spacing="-1.5">LibreMedicine</text>
  <text x="362" y="310" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="32" fill="#ffffff">Free, open medical exam questions</text>
</svg>`;
  await writeFile(path.join(STORE, name), await sharp(Buffer.from(source)).png().toBuffer());
  console.log(`wrote docs/store/images/${name}`);
}

await png(svg(monogram(0.9, LIGHT.ink), LIGHT.tile), 1024, "icon-only.png");
// @capacitor/assets insets each layer by 16.7%, so this image fills the visible 72 of
// Android's 108 units, and the safe circle (66 units across) is 66/72 of its width.
// Half the monogram's diagonal (with its stroke) is 13.5 of 32 units at scale 1, so the
// scale must stay under 1.08; 0.9 matches the iPhone icon.
await png(svg(monogram(0.9, LIGHT.ink)), 1024, "icon-foreground.png");
await png(svg("", LIGHT.tile), 1024, "icon-background.png");
await png(splash(LIGHT), 2732, "splash.png");
await png(splash(DARK), 2732, "splash-dark.png");
await png(svg(monogram(0.9, LIGHT.ink), LIGHT.tile), 512, "play-icon-512.png", STORE);
await featureGraphic("play-feature-1024x500.png");
