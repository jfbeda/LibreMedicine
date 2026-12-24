"use client";

/**
 * The folded options (53.1): one button, "Show the answer options", with a down arrow.
 * After pressing it, focus moves to the first option, so keyboard and screen-reader users
 * carry on from there.
 */
export function ShowOptionsButton({ onShow, optionsName }: { onShow: () => void; optionsName: string }) {
  return (
    <div className="options-folded">
      <p className="muted small">Think of your answer first, then show the options.</p>
      <button
        type="button"
        className="button button-secondary show-options"
        aria-expanded={false}
        onClick={() => {
          onShow();
          requestAnimationFrame(() =>
            document.querySelector<HTMLInputElement>(`input[type="radio"][name="${optionsName}"]`)?.focus(),
          );
        }}
      >
        Show the answer options{" "}
        <span aria-hidden="true" className="show-options-arrow">
          ▾
        </span>
      </button>
    </div>
  );
}
