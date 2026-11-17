"use client";

import { useSyncExternalStore } from "react";

/**
 * Remembers in this browser whether the user has opted in to unreviewed drafts
 * (decision D4: hidden unless the user opts in). A per-browser convenience for now;
 * it can move to the user's profile later. Storage may be unavailable (private
 * windows), so every access is guarded and the default is "hidden".
 */
const KEY = "libremedicine:show-unreviewed";
const EVENT = "libremedicine:show-unreviewed-change";

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function setShowDrafts(value: boolean): void {
  try {
    window.localStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    // Storage unavailable: the choice just won't be remembered.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useShowDrafts(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
