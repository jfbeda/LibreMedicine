"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ImageCredit } from "@/components/ImageCredit";
import { Paragraphs } from "@/components/Paragraphs";
import type { LegacyQuestionImage, QuestionImage } from "@/lib/images/credit";
import { QUESTION_IMAGE_ALT } from "@/lib/images/image";
import {
  EXAM_ENOUGH_PEOPLE,
  NOT_ENOUGH_PEOPLE_NOTE,
  clockText,
  formatDuration,
  examShortcutFor,
  parseExamChoices,
  parseExamFlags,
  parseExamResult,
  type ExamResult,
} from "@/lib/practice/exam";
import {
  examEntry,
  readExamRaw,
  saveExamChoices,
  saveExamFlags,
  saveExamResult,
  subscribeExam,
} from "@/lib/practice/exam-store";
import { useShortcutsEnabled } from "@/lib/questions/shortcut-setting";
import { letterRange } from "@/lib/questions/shortcuts";
import type { OptionLetter } from "@/lib/questions/types";
import { useFoldedOptions } from "@/lib/questions/options-setting";
import { reviewHref } from "@/lib/questions/review";
import { ShowOptionsButton } from "@/components/ShowOptionsButton";
import { restartPractice } from "../actions";
import { submitExam } from "./actions";
import { ScoreCurve } from "./ScoreCurve";

export type ExamQuestion = {
  id: string;
  stem: string;
  image: QuestionImage | LegacyQuestionImage | null;
  options: [OptionLetter, string][];
};

function subscribeClock(onTick: () => void): () => void {
  const timer = window.setInterval(onTick, 1000);
  return () => window.clearInterval(timer);
}
const nowSeconds = () => Math.floor(Date.now() / 1000);

/** The timer in the top right: time since the exam started, counting up. */
function ExamTimer({ startedAt }: { startedAt: number }) {
  const now = useSyncExternalStore(subscribeClock, nowSeconds, () => null);
  const elapsed = now === null || startedAt <= 0 ? null : now - Math.floor(startedAt / 1000);
  return (
    <p className="exam-timer" role="timer">
      <span className="visually-hidden">Time taken: </span>
      <span aria-hidden="true">⏱ </span>
      {elapsed === null ? "–:––" : clockText(elapsed)}
    </p>
  );
}

function preview(stem: string, max = 140): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/**
 * Exam mode (39.14): one question at a time, a timer counting up, and nothing about the
 * answers until the whole set is submitted. Choices are kept in this browser as they're
 * made, so a refresh keeps the exam; the results are kept too, so a refresh shows them.
 */
export function ExamRunner({
  questions,
  session,
  startedAt,
  incognito,
}: {
  questions: ExamQuestion[];
  session: string;
  startedAt: number;
  incognito: boolean;
}) {
  const ids = useMemo(() => questions.map((q) => q.id), [questions]);
  const raw = useSyncExternalStore(subscribeExam, readExamRaw, () => null);
  const entry = useMemo(() => examEntry(raw, startedAt), [raw, startedAt]);
  // This tab's own changes win, so the exam works even if storage is blocked.
  const [changed, setChanged] = useState<Record<string, OptionLetter>>({});
  const [submitted, setSubmitted] = useState<ExamResult | null>(null);
  const choices = useMemo(
    () => ({ ...parseExamChoices(entry.choices, ids), ...changed }),
    [entry.choices, ids, changed],
  );
  const result = submitted ?? parseExamResult(entry.result);

  const [index, setIndex] = useState(0);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Move focus to the new question's heading when the reader moves (not on first load).
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [index, checking]);

  // Questions flagged to come back to before submitting (40.2), kept like the choices.
  const storedFlags = useMemo(() => parseExamFlags(entry.flags, ids), [entry.flags, ids]);
  const [flagChanges, setFlagChanges] = useState<string[] | null>(null);
  const flagged = useMemo(() => new Set(flagChanges ?? storedFlags), [flagChanges, storedFlags]);
  const [flagNews, setFlagNews] = useState("");
  const [shortcutsOn] = useShortcutsEnabled();

  const toggleFlag = useCallback(
    (id: string, number: number) => {
      const on = !flagged.has(id);
      const next = ids.filter((x) => (x === id ? on : flagged.has(x)));
      setFlagChanges(next);
      saveExamFlags(startedAt, next);
      setFlagNews(on ? `Question ${number} flagged for review.` : `Flag removed from question ${number}.`);
    },
    [flagged, ids, startedAt],
  );

  // Keyboard shortcuts on the question on screen, unless turned off (WCAG 2.1.4): F flags or
  // unflags it (40.2), A to E choose an option and Enter moves on (42.5). Re-attached on every
  // render, like the question page's, so it always sees the current question and choices.
  const showingQuestion = !result && !checking;
  // "Hide the answer options until I click" (53.1): each question starts folded; once shown, it stays shown.
  const fold = useFoldedOptions(questions[index]?.id ?? "");
  useEffect(() => {
    const current = questions[index];
    if (!shortcutsOn || !showingQuestion || !current) return;
    function onKey(e: KeyboardEvent) {
      const t = e.target instanceof HTMLElement ? e.target : null;
      const action = examShortcutFor(
        {
          key: e.key,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          altKey: e.altKey,
          target: {
            tag: t?.tagName ?? "",
            type: t instanceof HTMLInputElement ? t.type : undefined,
            isContentEditable: t?.isContentEditable,
          },
        },
        current.options.map(([l]) => l),
      );
      if (!action) return;
      if (action.type === "select" && fold.folded) return; // options folded away (53.1)
      e.preventDefault();
      if (action.type === "flag") toggleFlag(current.id, index + 1);
      else if (action.type === "select") {
        choose(action.letter);
        // Focus the option too, so screen readers announce the choice.
        document.querySelector<HTMLInputElement>(`input[name="exam-${current.id}"][value="${action.letter}"]`)?.focus();
      } else if (index < questions.length - 1) go(index + 1);
      else {
        moved.current = true;
        setChecking(true);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  if (result) return <ExamResults result={result} questions={questions} incognito={incognito} />;

  const total = questions.length;
  const q = questions[index];
  const answered = ids.filter((id) => choices[id]).length;
  const unanswered = ids.map((id, i) => (choices[id] ? null : i + 1)).filter((n): n is number => n !== null);
  const flaggedNumbers = ids.map((id, i) => (flagged.has(id) ? i + 1 : null)).filter((n): n is number => n !== null);
  const isFlagged = flagged.has(q.id);

  function go(to: number) {
    moved.current = true;
    setChecking(false);
    setIndex(Math.min(total - 1, Math.max(0, to)));
  }

  function choose(letter: OptionLetter) {
    const next = { ...choices, [q.id]: letter };
    setChanged((c) => ({ ...c, [q.id]: letter }));
    saveExamChoices(startedAt, next);
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await submitExam(session, String(startedAt), choices, incognito);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        saveExamResult(startedAt, res.result);
        setSubmitted(res.result);
        window.scrollTo({ top: 0 });
      } catch {
        setError("Your exam couldn't be submitted. Check your connection and try again: your answers are kept.");
      }
    });
  }

  return (
    <div className="stack exam">
      <div className="exam-bar">
        <p className="small">
          <strong>Exam</strong> · {answered} of {total} answered
          {incognito && <span className="badge incognito-badge">Incognito: nothing is saved</span>}
        </p>
        <ExamTimer startedAt={startedAt} />
      </div>

      {checking ? (
        <section className="stack reading" aria-labelledby="exam-check">
          <h2 id="exam-check" ref={headingRef} tabIndex={-1}>
            Submit your exam?
          </h2>
          {unanswered.length > 0 ? (
            <p className="notice">
              You haven&apos;t answered {unanswered.length === 1 ? "question" : "questions"} {unanswered.join(", ")}.
              Unanswered questions count as wrong.
            </p>
          ) : (
            <p>You&apos;ve answered every question. Once submitted, you&apos;ll see your score and the answers.</p>
          )}
          {flaggedNumbers.length > 0 && (
            <div className="notice stack">
              <p>
                <span className="flag-icon" aria-hidden="true">
                  ⚑
                </span>
                You flagged {flaggedNumbers.length === 1 ? "this question" : "these questions"} for review:
              </p>
              <div className="row">
                {flaggedNumbers.map((n) => (
                  <button key={n} type="button" className="button button-secondary" onClick={() => go(n - 1)}>
                    Question {n}
                  </button>
                ))}
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="notice notice-error">
              <strong>Error: </strong>
              {error}
            </p>
          )}
          <div className="row">
            <button type="button" className="button" onClick={submit} disabled={pending}>
              {pending ? "Marking…" : "Submit exam"}
            </button>
            <button type="button" className="button button-secondary" onClick={() => go(index)} disabled={pending}>
              Back to the questions
            </button>
          </div>
        </section>
      ) : (
        <section className="stack" aria-labelledby="exam-question">
          <div className="row exam-question-top">
            <h2 id="exam-question" ref={headingRef} tabIndex={-1} className="exam-question-heading">
              Question {index + 1} of {total}
              {isFlagged && <span className="exam-flagged-label">
                  {" "}
                  · <span className="flag-icon" aria-hidden="true">⚑</span>Flagged
                </span>}
            </h2>
            <button
              type="button"
              className={`button button-secondary exam-flag${isFlagged ? " exam-flag-on" : ""}`}
              aria-pressed={isFlagged}
              aria-keyshortcuts={shortcutsOn ? "F" : undefined}
              onClick={() => toggleFlag(q.id, index + 1)}
            >
              <span className="flag-icon" aria-hidden="true">
                ⚑
              </span>
              Flag for review
            </button>
          </div>
          <div className="prose stem reading">
            <Paragraphs text={q.stem} />
            {q.image && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- user images from our own storage bucket */}
                <img src={q.image.url} alt={QUESTION_IMAGE_ALT} className="question-image" loading="lazy" />
                <ImageCredit image={q.image} />
              </>
            )}
          </div>
          {fold.folded ? (
            <div className="reading">
              <ShowOptionsButton onShow={fold.show} optionsName={`exam-${q.id}`} />
            </div>
          ) : (
            <fieldset className="options reading" data-fold-pending={fold.serverRendered ? "" : undefined}>
              <legend className="visually-hidden">Choose one answer</legend>
              {q.options.map(([letter, text]) => (
                <label key={letter} className={`option${choices[q.id] === letter ? " option-selected" : ""}`}>
                  <input
                    type="radio"
                    name={`exam-${q.id}`}
                    value={letter}
                    checked={choices[q.id] === letter}
                    onChange={() => choose(letter)}
                  />
                  <span className="option-letter">{letter}</span>
                  <span>{text}</span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="row reading exam-nav">
            <button type="button" className="button button-secondary" onClick={() => go(index - 1)} disabled={index === 0}>
              Previous
            </button>
            {index < total - 1 ? (
              <button type="button" className="button" onClick={() => go(index + 1)}>
                Next question
              </button>
            ) : (
              <button
                type="button"
                className="button"
                onClick={() => {
                  moved.current = true;
                  setChecking(true);
                }}
              >
                Finish
              </button>
            )}
          </div>
        </section>
      )}

      <p role="status" className="visually-hidden">
        {flagNews}
      </p>
      <nav aria-label="Exam questions" className="exam-grid reading">
        <ol>
          {questions.map((question, i) => (
            <li key={question.id}>
              <button
                type="button"
                className={`exam-grid-button${choices[question.id] ? " exam-grid-answered" : ""}${
                  flagged.has(question.id) ? " exam-grid-flagged" : ""
                }`}
                aria-current={!checking && i === index ? "step" : undefined}
                onClick={() => go(i)}
              >
                {i + 1}
                {flagged.has(question.id) && <span className="flag-icon-after" aria-hidden="true">⚑</span>}
                <span className="visually-hidden">
                  {choices[question.id] ? " (answered" : " (not answered"}
                  {flagged.has(question.id) ? ", flagged)" : ")"}
                </span>
              </button>
            </li>
          ))}
        </ol>
        {!checking && (
          <button
            type="button"
            className="link-button small"
            onClick={() => {
              moved.current = true;
              setChecking(true);
            }}
          >
            Submit the exam now
          </button>
        )}
        {!checking && shortcutsOn && (
          <p className="small muted shortcut-hint">
            Tip: press {letterRange(q.options.map(([l]) => l))} to choose, Enter for the next question and F to flag
            a question for review. <Link href="/account#keyboard-shortcuts">Turn off</Link>
          </p>
        )}
      </nav>
    </div>
  );
}

function ExamResults({
  result,
  questions,
  incognito,
}: {
  result: ExamResult;
  questions: ExamQuestion[];
  incognito: boolean;
}) {
  const stems = new Map(questions.map((q) => [q.id, q.stem]));
  const wrong = result.questions.filter((q) => !q.correct).map((q) => q.id);
  const percent = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0;
  return (
    <div className="stack exam-results">
      <h2>Your exam result</h2>
      <p className="exam-score">
        <strong>
          {result.score} of {result.total} correct ({percent}%)
        </strong>
        {result.seconds !== null && <> in {formatDuration(result.seconds)}</>}
      </p>
      {incognito ? (
        <p className="muted small">Incognito: nothing from this exam was saved.</p>
      ) : (
        !result.saved &&
        result.questions.some((q) => q.chosen) && (
          <p className="notice small">Your answers couldn&apos;t be saved, so they won&apos;t count towards your progress.</p>
        )
      )}

      <section className="stack" aria-labelledby="exam-curve">
        <h3 id="exam-curve">How others would be expected to do</h3>
        <p className="small muted">
          The chance of each score for a LibreMedicine user, worked out from how hard each question has proved and how
          people have done on other questions.
        </p>
        <ScoreCurve curve={result.curve} score={result.score} />
        {result.people < EXAM_ENOUGH_PEOPLE && <p className="small muted">{NOT_ENOUGH_PEOPLE_NOTE}</p>}
      </section>

      <section className="stack" aria-labelledby="exam-answers">
        <h3 id="exam-answers">The answers</h3>
        <ol className="exam-answers">
          {result.questions.map((q) => (
            <li key={q.id} className="stack">
              <p>{preview(stems.get(q.id) ?? "")}</p>
              <p className={q.correct ? "result-correct" : "result-wrong"}>
                <strong>
                  <span aria-hidden="true">{q.correct ? "✓ " : "✗ "}</span>
                  {q.correct ? "Correct" : q.chosen ? "Incorrect" : "Not answered"}
                </strong>
                {q.chosen && (
                  <>
                    {" "}
                    · You chose {q.chosen}. {q.chosenText}
                  </>
                )}
              </p>
              {!q.correct && (
                <p className="small">
                  Answer: {q.answer}. {q.answerText}
                </p>
              )}
              <p className="small">
                {q.chosen ? (
                  // Opens it answered with the same choice (54.1): explanation and references, nothing saved.
                  <Link href={reviewHref(q.id, q.chosen)}>See the explanation</Link>
                ) : (
                  <Link href={`/questions/${q.id}`}>Open this question to answer it</Link>
                )}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <div className="row">
        <Link className="button" href="/practice">
          New exam or practice
        </Link>
        {wrong.length > 0 && (
          <form action={restartPractice}>
            <input type="hidden" name="session" value={wrong.join(".")} />
            {incognito && <input type="hidden" name="mode" value="incognito" />}
            <button type="submit" className="button button-secondary">
              Practise the ones I got wrong
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
