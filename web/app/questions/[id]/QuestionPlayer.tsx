"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnswerDetails } from "@/components/AnswerDetails";
import { useAppPlatform } from "@/lib/app/native-client";
import { MilestoneDialog } from "@/components/MilestoneDialog";
import { milestoneKind, shouldShowMilestone } from "@/lib/donate/milestone";
import { readShownMilestones, rememberShownMilestone } from "@/lib/donate/milestone-store";
import { revealFromKey, type AnswerKey, type AnswerReveal } from "@/lib/questions/answer";
import { rememberIncognitoAnswer } from "@/lib/practice/incognito-store";
import { parseMode, parseStartedAt } from "@/lib/practice/session";
import { useShortcutsEnabled } from "@/lib/questions/shortcut-setting";
import { letterRange, shortcutFor } from "@/lib/questions/shortcuts";
import type { OptionLetter } from "@/lib/questions/types";
import { useFoldedOptions } from "@/lib/questions/options-setting";
import { parseReviewLetter } from "@/lib/questions/review";
import { ShowOptionsButton } from "@/components/ShowOptionsButton";
import { checkTryAnswer, getTryAnswerKey } from "@/app/try/actions";
import { getAnswerExtras, getAnswerKey, submitAnswer } from "./actions";
import { AnsweredOptions } from "./AnsweredOptions";
import { QuestionComments } from "./QuestionComments";
import { RatingPrompt } from "./RatingPrompt";

/**
 * Lets the user pick an option and submit. While the question is read, the answer key
 * (answer and explanation) loads in the background, so the result shows the moment
 * "Submit answer" is pressed (33.8); meanwhile the server marks and saves the attempt,
 * and its result wins if they ever differ (an edit in between). Without the key yet,
 * it waits for the server as before. The extras follow.
 * Right and wrong are shown with words and icons, not colour alone.
 *
 * `trial` is "Try 10 questions without signing up" (26.2): the answer is checked but not
 * saved, and there are no extras (answer bars, prompts) or edit button. `onAnswered`
 * tells the page whether it was right, for the score.
 */
export function QuestionPlayer({
  questionId,
  options,
  trial = false,
  onAnswered,
}: {
  questionId: string;
  options: [OptionLetter, string][];
  trial?: boolean;
  /** Called once marked, with whether it was right and the letter chosen (the taster keeps both, 48.1). */
  onAnswered?: (correct: boolean, chosen: OptionLetter) => void;
}) {
  const [selected, setSelected] = useState<OptionLetter | null>(null);
  const [reveal, setReveal] = useState<AnswerReveal | null>(null);
  const [saved, setSaved] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);
  const keyRef = useRef<AnswerKey | null>(null);
  const [askRating, setAskRating] = useState(false);
  const [milestone, setMilestone] = useState<number | null>(null);
  const [addEmailReminder, setAddEmailReminder] = useState(false);
  const [answerTotal, setAnswerTotal] = useState<number | undefined>(undefined);
  // Opened from exam results with ?review=B (54.1): shown answered, nothing saved.
  const [reviewing, setReviewing] = useState(false);
  // No donation prompt inside the phone app (28.1): app store rules on payment links.
  // (The write-a-question nudge is fine there.)
  const inApp = useAppPlatform() !== null;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const resultRef = useRef<HTMLParagraphElement>(null);

  // Fetch the answer key while the question is read (33.8). If it fails, submitting just waits for the server.
  useEffect(() => {
    let live = true;
    (trial ? getTryAnswerKey(questionId) : getAnswerKey(questionId))
      .then((key) => {
        if (!live) return;
        keyRef.current = key;
        // ?review=B (54.1): show it answered with B, as chosen in an exam. Nothing is saved.
        const review = trial ? null : parseReviewLetter(new URLSearchParams(window.location.search).get("review"), letters);
        if (key && review) {
          setSelected(review);
          setReveal(revealFromKey(key, review));
          setReviewing(true);
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // `letters` is read once, when the key arrives; it only changes with the question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId, trial]);

  // Move keyboard and screen-reader focus to the result once answered (not again when
  // the extras arrive, which would pull focus back from wherever the user has moved it).
  const answered = reveal !== null;
  useEffect(() => {
    if (answered) resultRef.current?.focus();
  }, [answered]);

  // Keyboard shortcuts (25.4): A–E choose, Enter or Space submits, then goes to the next
  // question. The rules (what's ignored while typing, etc.) are in lib/questions/shortcuts.ts.
  const [shortcutsOn, setShortcutsOn] = useShortcutsEnabled();
  // "Hide the answer options until I click" (53.1).
  const fold = useFoldedOptions(questionId);
  const formRef = useRef<HTMLFormElement>(null);
  const letters = options.map(([l]) => l);
  useEffect(() => {
    if (!shortcutsOn) return;
    function onKey(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return; // e.g. the thank-you (27.1) is open
      if (fold.folded && !answered) return; // options folded away (53.1): nothing to choose yet
      const el = e.target instanceof HTMLElement ? e.target : document.body;
      const action = shortcutFor(
        {
          key: e.key,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          altKey: e.altKey,
          target: {
            tag: el.tagName,
            type: el instanceof HTMLInputElement ? el.type : undefined,
            name: el instanceof HTMLInputElement ? el.name : undefined,
            isContentEditable: el.isContentEditable,
          },
        },
        { revealed: answered, letters, selected, pending },
      );
      if (!action) return;
      e.preventDefault(); // e.g. Space would otherwise scroll the page
      if (action.type === "select") {
        setSelected(action.letter);
        // Focus the option too, so screen readers announce the choice.
        formRef.current?.querySelector<HTMLInputElement>(`input[name="answer"][value="${action.letter}"]`)?.focus();
      } else if (action.type === "submit") {
        submit();
      } else {
        // Wherever the page's "Next question" (or "See results") button leads; nothing if there isn't one.
        document.querySelector<HTMLAnchorElement>("[data-shortcut-next]")?.click();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  /**
   * Incognito practice (39.4) comes from the address (&mode=incognito). Read when
   * answering, not while rendering, so the player needs no Suspense boundary of its own.
   */
  function incognitoSession(): { startedAt: number } | null {
    if (trial) return null;
    const params = new URLSearchParams(window.location.search);
    if (parseMode(params.get("mode")) !== "incognito") return null;
    return { startedAt: parseStartedAt(params.get("t")) };
  }

  function submit() {
    if (!selected) return;
    setError(null);
    const key = keyRef.current;
    const incognito = incognitoSession();
    if (key && letters.includes(selected)) {
      // Instant: show the result from the key, then save in the background.
      const instant = revealFromKey(key, selected);
      setReveal(instant);
      onAnswered?.(instant.correct, selected);
      if (incognito) rememberIncognitoAnswer(incognito.startedAt, questionId, instant.correct);
      if (!trial) void saveInBackground(selected, instant, incognito !== null);
      return;
    }
    startTransition(async () => {
      try {
        const result = trial
          ? await checkTryAnswer(questionId, selected)
          : await submitAnswer(questionId, selected, incognito !== null);
        if (result.ok) {
          setReveal(result.reveal);
          onAnswered?.(result.reveal.correct, selected);
          if (incognito) rememberIncognitoAnswer(incognito.startedAt, questionId, result.reveal.correct);
          if (trial) return; // nothing saved, and no extras for logged-out visitors
          setSaved(result.saved);
          void loadExtras(incognito !== null);
        } else {
          setError(result.error);
        }
      } catch {
        setError("Something went wrong checking your answer. Please try again.");
      }
    });
  }

  // The server marks and saves the answer shown instantly; its verdict wins if the
  // question changed in between. Then the extras load, as they include this answer.
  async function saveInBackground(chosen: OptionLetter, instant: AnswerReveal, incognito: boolean) {
    try {
      const result = await submitAnswer(questionId, chosen, incognito);
      if (!result.ok) {
        setSaved(false);
        setSaveError(result.error);
        return;
      }
      setSaved(result.saved);
      if (result.reveal.correct !== instant.correct || result.reveal.answer !== instant.answer) {
        setReveal(result.reveal);
      }
      void loadExtras(incognito);
    } catch {
      setSaved(false);
    }
  }

  // Right or wrong shows straight away; the answer bars, measured difficulty and the
  // occasional prompts follow when they arrive (task 23.1). If they fail, they're left out.
  async function loadExtras(incognito: boolean) {
    try {
      const extras = await getAnswerExtras(questionId, incognito);
      setReveal((r) => (r ? { ...r, distribution: extras.distribution, difficulty: extras.difficulty ?? r.difficulty } : r));
      setAskRating(extras.askRating);
      // The thank-you every 100 questions (27.1), or the nudge to write one every 20 (36.2),
      // once per milestone on this device.
      if (extras.answerCount !== undefined && shouldShowMilestone(extras.answerCount, readShownMilestones())) {
        rememberShownMilestone(extras.answerCount);
        setAnswerTotal(extras.answerTotal);
        setAddEmailReminder(extras.addEmailReminder === true);
        setMilestone(extras.answerCount);
      }
    } catch {
      // Nothing to show: the result and explanation are already on screen.
    }
  }

  if (!reveal) {
    return (
      <form
        ref={formRef}
        className="stack reading"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {fold.folded ? (
          <ShowOptionsButton onShow={fold.show} optionsName="answer" />
        ) : (
          <fieldset className="options" disabled={pending} data-fold-pending={fold.serverRendered ? "" : undefined}>
            <legend className="visually-hidden">Choose one answer</legend>
            {options.map(([letter, text]) => (
              <label key={letter} className={`option${selected === letter ? " option-selected" : ""}`}>
                <input
                  type="radio"
                  name="answer"
                  value={letter}
                  checked={selected === letter}
                  onChange={() => setSelected(letter)}
                />
                <span className="option-letter">{letter}</span>
                <span>{text}</span>
              </label>
            ))}
          </fieldset>
        )}
        {error && (
          <p role="alert" className="notice notice-error">
            <strong>Error: </strong>
            {error}
          </p>
        )}
        <button type="submit" className="button button-wide" disabled={!selected || pending}>
          {pending ? "Checking…" : "Submit answer"}
        </button>
        {/* Only on screens with a mouse or trackpad (CSS), where a keyboard is likely. */}
        {shortcutsOn && (
          <p className="small muted shortcut-hint">
            Tip: press {letterRange(letters)} to answer, Enter to submit, and Enter again for the next question.{" "}
            {trial ? (
              // Logged-out visitors can't reach the Account page, so turn them off right here (WCAG 2.1.4).
              <button type="button" className="link-button" onClick={() => setShortcutsOn(false)}>
                Turn off
              </button>
            ) : (
              <Link href="/account#keyboard-shortcuts">Turn off</Link>
            )}
          </p>
        )}
      </form>
    );
  }

  const { correct, chosen, answer, distribution, optionExplanations } = reveal;

  /** Back to the unanswered question (54.1), to try it afresh; that answer is saved as usual. */
  function answerAgain() {
    setReviewing(false);
    setReveal(null);
    setSelected(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("review");
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <div className="answered-layout">
        <div className="stack">
          {reviewing && (
            <p className="row small muted review-note">
              <span>Your answer from the exam. Nothing new has been saved.</span>
              <button type="button" className="link-button" onClick={answerAgain}>
                Answer it again
              </button>
            </p>
          )}
          <p
            ref={resultRef}
            tabIndex={-1}
            role="status"
            className={`notice ${correct ? "notice-correct" : "notice-error"}`}
          >
            <strong>
              <span aria-hidden="true">{correct ? "✓ " : "✗ "}</span>
              {correct ? "Correct." : "Incorrect."}
            </strong>{" "}
            You chose {chosen}.{!correct && ` The answer is ${answer}.`}
          </p>

          <AnsweredOptions
            options={options}
            chosen={chosen}
            answer={answer}
            distribution={distribution}
            reasons={optionExplanations}
            references={reveal.references}
          />

          {askRating && <RatingPrompt questionId={questionId} />}

          {milestone !== null && !(inApp && milestoneKind(milestone) === "donate") && (
            <MilestoneDialog
              count={milestone}
              totalAnswers={answerTotal}
              kind={addEmailReminder ? "add-email" : milestoneKind(milestone)}
              onClose={() => setMilestone(null)}
            />
          )}

          {!saved && (
            <p className="muted small" role="status">
              {saveError ? `${saveError} ` : ""}Your answer couldn&apos;t be saved this time, so it won&apos;t count
              towards your progress.
            </p>
          )}
        </div>

        <div className="stack">
          <AnswerDetails reveal={reveal} />
          {!trial && (
          <p className="row">
            <Link href={`/questions/${questionId}/edit`} className="button button-secondary">
              Edit question
            </Link>
            <span className="muted small">Spotted a mistake or a clearer way to put it? Anyone can improve it.</span>
          </p>
          )}
        </div>
      </div>
      {/* The comments board (37.3), only once answered and not in the logged-out trial. */}
      {!trial && <QuestionComments questionId={questionId} />}
    </>
  );
}
