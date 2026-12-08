"use client";

import { useSyncExternalStore } from "react";
import { parseSavedSession, serializeSavedSession, type SavedSession } from "./saved-session";

/** The browser side of saved-session.ts (26.4): localStorage, shared across tabs. */
const STORAGE_KEY = "lm-practice-session";
const CHANGE_EVENT = "lm-practice-session-change";

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage blocked: nothing saved
  }
}

export function saveSession(s: SavedSession): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeSavedSession(s));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearSavedSession(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange); // other tabs
  window.addEventListener(CHANGE_EVENT, onChange); // this tab
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

// The snapshot must be the same object while the stored text is unchanged.
let lastRaw: string | null = null;
let lastParsed: SavedSession | null = null;
function snapshot(): SavedSession | null {
  const raw = readRaw();
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastParsed = parseSavedSession(raw, Date.now());
  }
  return lastParsed;
}

/** The saved session, or null (always null while rendering on the server). */
export function useSavedSession(): SavedSession | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
