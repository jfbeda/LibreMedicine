"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { HIDE_OPTIONS_KEY } from "./options-fold";

/**
 * "Hide the answer options until I click" (53.1), off unless turned on. Kept in this
 * browser, like the keyboard shortcuts setting, so it applies before the page has asked
 * the server anything and the options never flash up. The layout's inline script reads the
 * same key, so a page arriving from the server already hides them (see globals.css).
 */
const CHANGE_EVENT = "lm-hide-options-change";

function read(): boolean {
  try {
    return window.localStorage.getItem(HIDE_OPTIONS_KEY) === "on";
  } catch {
    return false; // storage blocked: keep the default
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

export function useHideOptions(): [boolean, (on: boolean) => void] {
  const hide = useSyncExternalStore(subscribe, read, () => false);
  const setHide = useCallback((on: boolean) => {
    try {
      if (on) window.localStorage.setItem(HIDE_OPTIONS_KEY, "on");
      else window.localStorage.removeItem(HIDE_OPTIONS_KEY);
      document.documentElement.dataset.hideOptions = on ? "on" : "";
    } catch {
      // Storage blocked: nothing to remember it in.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  return [hide, setHide];
}

const noSubscribe = () => () => {};

/**
 * Whether one question's options are folded away (53.1), and a way to show them. `key` is the
 * question's id, so each question starts folded (in exam mode, a question already opened stays open).
 * `serverRendered` is true until the page has started in the browser: the options are then
 * drawn but hidden by CSS when the setting is on, so they don't flash up.
 */
export function useFoldedOptions(key: string): { folded: boolean; serverRendered: boolean; show: () => void } {
  const [hide] = useHideOptions();
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [shown, setShown] = useState<string[]>([]);
  const show = useCallback(() => setShown((s) => (s.includes(key) ? s : [...s, key])), [key]);
  return { folded: isFolded(inBrowser, hide, shown, key), serverRendered: !inBrowser, show };
}

function isFolded(inBrowser: boolean, hide: boolean, shown: string[], key: string): boolean {
  return inBrowser && hide && !shown.includes(key);
}
