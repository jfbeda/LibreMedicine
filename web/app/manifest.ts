import type { MetadataRoute } from "next";

/**
 * The web app manifest (28.2), served at /manifest.webmanifest: lets phones add the site
 * to the home screen with the right name, icon and colours. Colours are the light theme's
 * tokens from globals.css (a manifest can't follow dark mode). Icons are made by
 * scripts/make-icons.mjs.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LibreMedicine",
    short_name: "LibreMedicine",
    description: "A free, open, community-built medical question bank.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b5cad",
    categories: ["education", "medical"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
