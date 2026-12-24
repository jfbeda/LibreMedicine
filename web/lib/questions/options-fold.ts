/**
 * "Hide the answer options until I click" (53.1): the storage key, and the tiny script the
 * layout runs before the page is drawn, so a page from the server hides the options at once
 * when the setting is on (no flash of options before the page starts in the browser).
 */
export const HIDE_OPTIONS_KEY = "lm-hide-options";

export const HIDE_OPTIONS_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(
  HIDE_OPTIONS_KEY,
)})==="on")document.documentElement.dataset.hideOptions="on"}catch(e){}`;
