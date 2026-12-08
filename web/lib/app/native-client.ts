"use client";

import { useSyncExternalStore } from "react";
import { appPlatform, type AppPlatform } from "./native";

/**
 * The browser side of native.ts (28.1). The user agent never changes while the page is
 * open, so there's nothing to subscribe to.
 */
const noSubscription = () => () => {};

/** "android" or "ios" inside the app; null in a browser and while rendering on the server. */
export function useAppPlatform(): AppPlatform | null {
  return useSyncExternalStore(
    noSubscription,
    () => appPlatform(navigator.userAgent),
    () => null,
  );
}

/**
 * A Capacitor plugin the app shell provides to the page, e.g. nativePlugin("Share"), or
 * undefined in a browser. Capacitor injects `window.Capacitor` into the site it loads, so
 * the website needs no Capacitor package; each caller types the few methods it uses.
 */
export function nativePlugin<T extends object>(name: string): T | undefined {
  if (typeof window === "undefined") return undefined;
  const capacitor = (window as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor;
  const plugin = capacitor?.Plugins?.[name];
  return plugin && typeof plugin === "object" ? (plugin as T) : undefined;
}

/** Whether the app provides a plugin (false in a browser and on the server). */
export function useNativePlugin(name: string): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => nativePlugin(name) !== undefined,
    () => false,
  );
}
