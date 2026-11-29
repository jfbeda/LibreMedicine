"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Whether the question page's keyboard shortcuts are on (25.4). WCAG 2.1.4 asks that
 * single-key shortcuts can be turned off. There's no profile field for it, so it's kept
 * in this browser (localStorage); on unless turned off.
 */
const STORAGE_KEY = "lm-keyboard-shortcuts";
const CHANGE_EVENT = "lm-keyboard-shortcuts-change";

function read(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true; // storage blocked: keep the default
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange); // other tabs
  window.addEventListener(CHANGE_EVENT, onChange); // this tab
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function useShortcutsEnabled(): [boolean, (on: boolean) => void] {
  const enabled = useSyncExternalStore(subscribe, read, () => true);
  const setEnabled = useCallback((on: boolean) => {
    try {
      if (on) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, "off");
    } catch {
      // Storage blocked: nothing to remember it in.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return [enabled, setEnabled];
}
