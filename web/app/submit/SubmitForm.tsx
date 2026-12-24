"use client";

import { DEFAULT_EXAMS, DEFAULT_LOCATIONS, tidyExam, tidyLocation, type DetailChoices } from "@/lib/questions/details";
import { DetailSelect } from "./DetailSelect";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { Paragraphs } from "@/components/Paragraphs";
import { ReferenceList } from "@/components/ReferenceList";
import { OPTION_LETTERS, type OptionLetter } from "@/lib/questions/types";
import { compareNatural, remapExplanation } from "@/lib/questions/order";
import { fillPlaceholders, hasBlanks, remapPlaceholders, toFileLetters } from "@/lib/questions/placeholders";
import {
  ANONYMOUS,
  buildReferences,
  citationsAsSaved,
  MAX_POINT_LABEL,
  MAX_POINTS,
  MAX_QUOTE_LENGTH,
  MAX_REFERENCES,
  submissionProblems,
  type PointRow,
  type SubmissionInput,
} from "@/lib/submissions/build";
import { citedNotes, citedNumbers, removalMapping, renumberCitations } from "@/lib/questions/citations";
import { pointKey } from "@/lib/questions/references";
import { splitOptionLines } from "@/lib/questions/split-reasons";
import { minorEditProblems } from "@/lib/submissions/minor";
import type { TagCount, TagSynonym } from "@/lib/questions/tags";
import { ImageUpload } from "./ImageUpload";
import { ImageCredit } from "@/components/ImageCredit";
import { buildImage, imageCreditProblems } from "@/lib/images/credit";
import { QUESTION_IMAGE_ALT } from "@/lib/images/image";
import { TagInput } from "./TagInput";
import { editQuestion, submitQuestion } from "./actions";
import { EditConflictNotice } from "./EditConflictNotice";
import { BibtexPaste } from "./BibtexPaste";
import { saveDraft } from "./draft-actions";
import { addToRows } from "@/lib/questions/bibtex";

const EDIT_CONFIRMATION =
  "My changes are my own work, not copied or reworded from any question bank, textbook or past paper. I release them under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0).";

const CONFIRMATION =
  "This question is my own original work. It is not copied or reworded from any question bank, textbook or past paper. I release it under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0).";


const emptyReference = { title: "", publisher: "", year: "", url: "", quote: "", points: [] as PointRow[] };

/** A note that names a page rather than a point ("p. 3", "pp. 4–5", "page 2"), so no box is offered for it (47.1). */
const isPageNote = (note: string) => /^(p{1,2}\.?\s|pages?\b)/i.test(note.trim());

const savedTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export function SubmitForm({
  tagCounts,
  tagSynonyms = [],
  tagDescriptions = {},
  initial,
  editQuestionId,
  baseVersion,
  username,
  detailChoices = { locations: DEFAULT_LOCATIONS, exams: DEFAULT_EXAMS },
  draftId = null,
  draftMissing = false,
}: {
  /** Tags already in the bank with their counts, most used first (for suggestions). */
  tagCounts: TagCount[];
  /** Merged tags (20.6), so typing a synonym adds its main tag. */
  tagSynonyms?: TagSynonym[];
  /** Tag descriptions (20.7), shown under suggestions. */
  tagDescriptions?: Record<string, string>;
  /** Starting values (used when editing). */
  initial?: SubmissionInput;
  /** When set, the form edits this existing question instead of adding a new one. */
  editQuestionId?: string;
  /** When editing, the version the page was opened at (22.1): a save is refused if someone saved since. */
  baseVersion?: number;
  /** The writer's username, if they've set one (for "Credit my username"). */
  username?: string | null;
  /** Locations and exams to offer: the standard ones and any already in the bank (33.12). */
  detailChoices?: DetailChoices;
  /** The draft this form was opened from (41.7), if any; `initial` holds its contents. */
  draftId?: string | null;
  /** The address named a draft that isn't there (submitted or deleted). */
  draftMissing?: boolean;
}) {
  const editing = Boolean(editQuestionId);

  // Links like /questions/x/edit#section-explanation: the form arrives after the page
  // shell, so scroll to the section and focus its first field once it's here.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id.startsWith("section-")) return;
    const section = document.getElementById(id);
    section?.scrollIntoView({ block: "start" });
    section?.querySelector<HTMLElement>("textarea, input, select")?.focus({ preventScroll: true });
  }, []);
  const blank = (): SubmissionInput => ({
    tags: [],
    stem: "",
    options: { A: "", B: "", C: "", D: "", E: "" },
    answer: "",
    // Starts empty (26.5): each option has its own reason box, so no per-option template lines.
    explanation: "",
    optionExplanations: { A: "", B: "", C: "", D: "", E: "" },
    location: "UK",
    exam: "UKMLA",
    references: [{ ...emptyReference }],
    needsReference: false,
    credit: username ? "username" : "anonymous",
    author: "",
    originalWork: false,
  });
  const [summary, setSummary] = useState("");
  const [minor, setMinor] = useState(false);
  // What this edit started from: the saved question and its version (22.1). Kept while the
  // person types, so a draft that someone else's save has overtaken is refused, not saved over it.
  const [base, setBase] = useState({ initial, version: baseVersion });
  const [input, setInput] = useState<SubmissionInput>(initial ?? blank);
  const [serverProblems, setServerProblems] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [pending, startTransition] = useTransition();
  // Drafts (41.7): which draft this form saves over, and the last save's message.
  const [draft, setDraft] = useState<string | null>(draftId);
  const [draftNote, setDraftNote] = useState<{ text: string; error?: boolean } | null>(
    draftMissing ? { text: "That draft couldn't be found: it may have been submitted or deleted.", error: true } : null,
  );
  const [savingDraft, startDraftSave] = useTransition();
  const onSaveDraft = () =>
    startDraftSave(async () => {
      const result = await saveDraft(input, draft);
      if (!result.ok) {
        setDraftNote({ text: result.problem, error: true });
        return;
      }
      setDraft(result.draftId);
      // Keep the draft in the address, so a refresh or a bookmark reopens it.
      window.history.replaceState(null, "", `/submit?draft=${result.draftId}`);
      setDraftNote({
        text: `Draft saved at ${savedTime.format(new Date(result.savedAt))}. Only you can see it; find it under My questions.`,
      });
    });

  // Nothing typed since the form started (or was refreshed): newer props from the server
  // (a later version) can replace it without losing anything.
  if (initial && input === base.initial && (initial !== base.initial || baseVersion !== base.version)) {
    setBase({ initial, version: baseVersion });
    setInput(initial);
  }

  // Next.js keeps visited pages alive but hidden (React's Activity, with Cache Components),
  // so after a save, coming back to Edit used to show "Changes saved" again (24.1). Once
  // this form is hidden after a save, start afresh from the latest saved version. A draft
  // that wasn't saved is kept as it is.
  const savedRef = useRef(false);
  const latestProps = useRef({ initial, baseVersion });
  useLayoutEffect(() => {
    latestProps.current = { initial, baseVersion };
  });
  useLayoutEffect(
    () => () => {
      if (!savedRef.current) return;
      savedRef.current = false;
      const fresh = latestProps.current;
      const next = fresh.initial ?? blank();
      setSubmittedId(null);
      setSummary("");
      setMinor(false);
      setConflict(false);
      setServerProblems([]);
      setTriedSubmit(false);
      setBase({ initial: fresh.initial ? next : undefined, version: fresh.baseVersion });
      setInput(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs only when the form is hidden or removed
    [],
  );

  const problems = useMemo(
    () => [
      ...submissionProblems(input),
      // A minor edit keeps the same options and answer, compared box by box with the version it started from.
      ...(editing && minor && base.initial ? minorEditProblems(base.initial, input) : []),
    ],
    [input, editing, minor, base.initial],
  );

  const set = <K extends keyof SubmissionInput>(key: K, value: SubmissionInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));
  const setOption = (letter: OptionLetter, value: string) =>
    setInput((prev) => ({ ...prev, options: { ...prev.options, [letter]: value } }));
  const setAnswer = (letter: OptionLetter) => setInput((prev) => ({ ...prev, answer: letter }));
  // Removing a reference renumbers later citations; citations of the removed one become
  // \cite{?}, "[citation needed]" (41.4), so nothing silently points at another source (26.6).
  const [removedNote, setRemovedNote] = useState("");
  const removeReference = (i: number) => {
    const mapping = removalMapping(i + 1, input.references.length);
    const texts = [input.explanation, ...Object.values(input.optionExplanations ?? {})];
    const wasCited = texts.some((t) => citedNumbers(t ?? "").includes(i + 1));
    setRemovedNote(
      wasCited
        ? `Reference ${i + 1} was cited, so those citations now read \\cite{?} and show as [citation needed]. Change them to another reference's number if one supports the claim.`
        : `Reference ${i + 1} removed.${i + 1 < input.references.length ? " Citations of later references were renumbered." : ""}`,
    );
    setInput({
      ...input,
      references: input.references.filter((_, j) => j !== i),
      explanation: renumberCitations(input.explanation, mapping),
      optionExplanations: Object.fromEntries(
        Object.entries(input.optionExplanations ?? {}).map(([l, t]) => [l, renumberCitations(t ?? "", mapping)]),
      ),
    });
  };
  // Older explanations put each option's reason in the general explanation ("C: …"):
  // offer to move those lines into the per-option boxes, never automatically (26.10).
  const [splitNote, setSplitNote] = useState("");
  const filledBoxes = OPTION_LETTERS.filter((l) => (input.options[l] ?? "").trim());
  const split = splitOptionLines(
    input.explanation,
    input.optionExplanations ?? {},
    filledBoxes,
    input.answer as OptionLetter | "",
  );
  const applySplit = () => {
    if (!split) return;
    setInput({ ...input, explanation: split.explanation, optionExplanations: split.reasons });
    const boxes = split.moved.map((l) => OPTION_LETTERS.indexOf(l) + 1).join(", ");
    setSplitNote(
      `Moved into the boxes under option${split.moved.length === 1 ? "" : "s"} ${boxes}. Check the preview before saving.` +
        (split.explanation.trim()
          ? ""
          : " The explanation is now empty, which is fine if every wrong option has a reason; or add the key point students should take away."),
    );
  };
  const setReason = (letter: OptionLetter, value: string) =>
    setInput((prev) => ({ ...prev, optionExplanations: { ...prev.optionExplanations, [letter]: value } }));
  const setReference = (i: number, key: Exclude<keyof typeof emptyReference, "points">, value: string) =>
    setInput((prev) => ({
      ...prev,
      references: prev.references.map((r, j) => (j === i ? { ...r, [key]: value } : r)),
    }));
  // A reference's points (47.1), such as NICE recommendation 1.3.4 and what it says.
  const setPoints = (i: number, update: (points: PointRow[]) => PointRow[]) =>
    setInput((prev) => ({
      ...prev,
      references: prev.references.map((r, j) => (j === i ? { ...r, points: update(r.points ?? []) } : r)),
    }));
  const addPoint = (i: number, label: string) => {
    const k = (input.references[i]?.points ?? []).length;
    setPoints(i, (points) => [...points, { label, text: "" }]);
    // Straight to the box that still needs filling in.
    requestAnimationFrame(() =>
      document.getElementById(`reference-${i + 1}-point-${k + 1}-${label ? "text" : "label"}`)?.focus(),
    );
  };
  const removePoint = (i: number, k: number) => setPoints(i, (points) => points.filter((_, j) => j !== k));
  const setPoint = (i: number, k: number, key: keyof PointRow, value: string) =>
    setPoints(i, (points) => points.map((p, j) => (j === k ? { ...p, [key]: value } : p)));
  /** Notes cited with reference box `n` that don't have a point yet, such as "1.3.4" from \cite[1.3.4]{n}. */
  const uncitedPoints = (n: number) => {
    const texts = [input.explanation, ...Object.values(input.optionExplanations ?? {})];
    const have = new Set((input.references[n - 1]?.points ?? []).map((p) => pointKey(p.label)));
    const notes = texts.flatMap((t) => citedNotes(t ?? "", n)).filter((note) => !isPageNote(note));
    return [...new Set(notes)].filter((note) => !have.has(pointKey(note)));
  };

  if (submittedId) {
    return (
      <div className="stack">
        <p role="status" className="notice notice-correct">
          <strong>
            <span aria-hidden="true">✓ </span>
            {editing ? "Changes saved." : "Thank you."}
          </strong>{" "}
          {editing ? "The new version is live." : "Your question is now in the bank."}
        </p>
        <p className="row">
          <Link href={`/questions/${submittedId}`} className="button">
            {editing ? "See the question" : "See your question"}
          </Link>
          {editing ? (
            <Link href={`/questions/${submittedId}/history`}>View history</Link>
          ) : (
            <>
              <button type="button" className="button button-secondary" onClick={() => window.location.reload()}>
                Write another question
              </button>
              <Link href="/my-questions">My questions</Link>
            </>
          )}
        </p>
      </div>
    );
  }

  // The preview shows options as students will see them: sorted alphabetically.
  const filledOptions = OPTION_LETTERS.filter((l) => (input.options[l] ?? "").trim()).sort((a, b) =>
    compareNatural(input.options[a] ?? "", input.options[b] ?? ""),
  );
  // Form letter -> letter students will see, so the preview explanation matches.
  const displayLetter = Object.fromEntries(filledOptions.map((l, i) => [l, OPTION_LETTERS[i]])) as Record<
    OptionLetter,
    OptionLetter
  >;
  // The editor's box numbers (\answer1) become form letters, then the letters students will see.
  const previewAnswer = displayLetter[input.answer as OptionLetter] ?? "";
  // Citations are numbered as they'll be saved, matching the preview's reference list (26.6).
  const previewExplanation = fillPlaceholders(
    remapExplanation(citationsAsSaved(toFileLetters(input.explanation), input.references), displayLetter),
    previewAnswer,
  );
  // Each option's reason (26.5), with its placeholders as students will see them.
  const previewReason = (l: OptionLetter) => {
    const reason = (input.optionExplanations?.[l] ?? "").trim();
    if (!reason) return "";
    const saved = citationsAsSaved(toFileLetters(reason), input.references);
    return fillPlaceholders(remapPlaceholders(saved, displayLetter), previewAnswer);
  };

  const previewReferences = buildReferences(input.references);

  // Own-work images are credited like a new question (username or Anonymous), or to the editor.
  const ownWorkName = (editing || input.credit === "username") && username ? username : ANONYMOUS;
  const previewImage =
    input.image && imageCreditProblems(input.image).length === 0 ? buildImage(input.image, ownWorkName) : null;

  return (
    <div className="submit-layout">
      <form
        className="stack practice-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTriedSubmit(true);
          setServerProblems([]);
          setConflict(false);
          if (problems.length) return;
          startTransition(async () => {
            const result = editQuestionId
              ? await editQuestion(editQuestionId, input, summary, minor, base.version)
              : await submitQuestion(input, draft);
            if (result.ok) {
              savedRef.current = true;
              // The draft was deleted with the submission: "Write another question" starts afresh.
              if (draft) window.history.replaceState(null, "", "/submit");
              setSubmittedId(result.questionId);
            }
            else if (result.conflict) setConflict(true);
            else setServerProblems(result.problems);
          });
        }}
      >
        <fieldset id="section-tags">
          <legend>Tags</legend>
          <TagInput value={input.tags} onChange={(tags) => set("tags", tags)} counts={tagCounts} synonyms={tagSynonyms} descriptions={tagDescriptions} />
        </fieldset>

        <fieldset id="section-stem">
          <legend>Question</legend>
          <label className="field">
            <span>
              Stem <span className="muted small">(the clinical scenario and the question)</span>
            </span>
            <textarea rows={8} value={input.stem} onChange={(e) => set("stem", e.target.value)} required />
          </label>
          <ImageUpload
            value={input.image}
            onChange={(image) => set("image", image)}
            savedUrl={base.initial?.image?.url}
            ownWorkCredit={ownWorkName === ANONYMOUS ? "Anonymous" : `your username (${ownWorkName})`}
          />
        </fieldset>

        <fieldset>
          <legend>Options and answer</legend>
          <p className="muted small">
            Write four or five options, then choose the one correct answer. Options are shown to students in
            alphabetical order, lettered A to E, so the boxes here are numbered instead. Under each option you can say
            why it&apos;s right or wrong; students see it under that option after answering.
          </p>
          <div className="stack">
            {OPTION_LETTERS.map((letter, i) => (
              <div key={letter} className="option-input">
                <label className="field grow">
                  <span>
                    Option {i + 1} {letter === "E" && <span className="muted small">(optional)</span>}
                  </span>
                  <input value={input.options[letter] ?? ""} onChange={(e) => setOption(letter, e.target.value)} />
                </label>
                <label className="row small">
                  <input
                    type="radio"
                    name="answer"
                    value={letter}
                    checked={input.answer === letter}
                    onChange={() => setAnswer(letter)}
                    aria-label={`Option ${i + 1} is the correct answer`}
                  />
                  Correct
                </label>
                <label className="field option-reason-input">
                  <span className="small">
                    Why is option {i + 1} {input.answer === letter ? "right" : input.answer ? "wrong" : "right or wrong"}?{" "}
                    <span className="muted">(optional)</span>
                  </span>
                  <textarea
                    rows={2}
                    value={input.optionExplanations?.[letter] ?? ""}
                    onChange={(e) => setReason(letter, e.target.value)}
                    aria-describedby="placeholder-help"
                  />
                </label>
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset id="section-explanation">
          <legend>Explanation</legend>
          <p className="muted small" id="placeholder-help">
            The key point students should take away. You can leave it empty if you&apos;ve said why each wrong option
            is wrong in the boxes above. Because letters can change, write <code>\correct</code> for the correct answer and <code>\answer1</code> to{" "}
            <code>\answer5</code> for an option, using the box numbers above, here and in the option boxes. Students see
            the right letter. Cite a reference with <code>{"\\cite{1}"}</code>, or <code>{"\\cite{1, 3}"}</code> for several, using
            the reference numbers below; students see a linked [1]. Add a page with <code>{"\\cite[p. 3]{1}"}</code>,
            which shows as [1, p. 3]. Write <code>{"\\cite{?}"}</code> after a claim that still needs a source: it
            shows as [citation needed].
            {/* Only while there's a blank left (24.6): an existing explanation usually has none. */}
            {hasBlanks(input.explanation) && " Replace each ______ with your reasoning."}
          </p>
          <label className="field">
            <textarea
              rows={6}
              aria-label="Explanation"
              value={input.explanation}
              onChange={(e) => set("explanation", e.target.value)}
              aria-describedby="placeholder-help"
            />
          </label>
          {split && (
            <p className="row small">
              <button type="button" className="button button-secondary" onClick={applySplit}>
                Move each option&apos;s lines into its own box
              </button>
              <span className="muted">
                This explanation has lines about particular options. Students will see them under those options.
              </span>
            </p>
          )}
          {splitNote && (
            <p role="status" className="small muted">
              {splitNote}
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend>References</legend>
          <p className="muted small">
            Cite a source anyone can check, such as a national guideline or the BNF. Only cite sources you are sure
            exist. Each reference needs a title or a link; pasting just a link is fine.
          </p>
          <div className="stack">
            {input.references.map((r, i) => (
              <div key={i} className="reference-row" role="group" aria-labelledby={`reference-row-${i + 1}`}>
                <p className="reference-row-number" id={`reference-row-${i + 1}`}>
                  Reference {i + 1} <span className="muted small">(cite as \cite{"{"}{i + 1}{"}"})</span>
                </p>
                <label className="field grow">
                  <span>
                    Title <span className="muted small">(optional with a link)</span>
                  </span>
                  <input value={r.title} onChange={(e) => setReference(i, "title", e.target.value)} />
                </label>
                <label className="field">
                  <span>
                    Publisher <span className="muted small">(optional)</span>
                  </span>
                  <input value={r.publisher} onChange={(e) => setReference(i, "publisher", e.target.value)} />
                </label>
                <label className="field year">
                  <span>
                    Year <span className="muted small">(optional)</span>
                  </span>
                  <input inputMode="numeric" value={r.year} onChange={(e) => setReference(i, "year", e.target.value)} />
                </label>
                <label className="field grow">
                  <span>
                    Link <span className="muted small">(optional, https://)</span>
                  </span>
                  <input type="url" value={r.url} onChange={(e) => setReference(i, "url", e.target.value)} />
                </label>
                {/* 41.5: the exact words from the source, so readers can check the claim. */}
                <label className="field reference-quote-input">
                  <span>
                    Sentence being cited <span className="muted small">(optional)</span>
                  </span>
                  <textarea
                    rows={2}
                    maxLength={MAX_QUOTE_LENGTH}
                    value={r.quote ?? ""}
                    onChange={(e) => setReference(i, "quote", e.target.value)}
                    aria-describedby={`reference-quote-help-${i + 1}`}
                  />
                  <span className="muted small" id={`reference-quote-help-${i + 1}`}>
                    Paste the exact words from the source that back up the claim. Readers see them under the reference.
                  </span>
                </label>
                <div className="reference-points-input" role="group" aria-labelledby={`reference-points-${i + 1}`}>
                  <p className="small" id={`reference-points-${i + 1}`}>
                    <strong>Points in this source</strong>{" "}
                    <span className="muted">(optional, such as NICE recommendation 1.3.4)</span>
                  </p>
                  {(r.points ?? []).map((p, k) => (
                    <div key={k} className="reference-point-row">
                      <label className="field point-label">
                        <span>Point</span>
                        <input
                          id={`reference-${i + 1}-point-${k + 1}-label`}
                          value={p.label}
                          maxLength={MAX_POINT_LABEL}
                          placeholder="1.3.4"
                          onChange={(e) => setPoint(i, k, "label", e.target.value)}
                        />
                      </label>
                      <label className="field grow">
                        <span>What it says</span>
                        <textarea
                          id={`reference-${i + 1}-point-${k + 1}-text`}
                          rows={2}
                          maxLength={MAX_QUOTE_LENGTH}
                          value={p.text}
                          onChange={(e) => setPoint(i, k, "text", e.target.value)}
                        />
                      </label>
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => removePoint(i, k)}
                        aria-label={`Remove point ${p.label.trim() || k + 1} from reference ${i + 1}`}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <p className="muted small">
                    Cite a point as \cite[1.3.4]{"{"}
                    {i + 1}
                    {"}"}. Readers can click “1.3.4” in the citation to jump to what it says.
                  </p>
                  <p className="row">
                    {uncitedPoints(i + 1).map((note) => (
                      <button key={note} type="button" className="button button-secondary" onClick={() => addPoint(i, note)}>
                        Add what {note} says
                      </button>
                    ))}
                    {(r.points ?? []).length < MAX_POINTS && (
                      <button type="button" className="button button-secondary" onClick={() => addPoint(i, "")}>
                        Add a point
                      </button>
                    )}
                  </p>
                </div>
                {input.references.length > 1 && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => removeReference(i)}
                    aria-label={`Remove reference ${i + 1}`}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            {removedNote && (
              <p role="status" className="small muted">
                {removedNote}
              </p>
            )}
            {input.references.length < MAX_REFERENCES && (
              <p>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() =>
                    setInput((prev) => ({ ...prev, references: [...prev.references, { ...emptyReference }] }))
                  }
                >
                  Add another reference
                </button>
              </p>
            )}
            <BibtexPaste
              onImport={(found) => {
                const result = addToRows(input.references, found, MAX_REFERENCES);
                setInput((prev) => ({ ...prev, references: result.rows }));
                return result;
              }}
            />
            <label className="row">
              <input
                type="checkbox"
                checked={input.needsReference}
                onChange={(e) => set("needsReference", e.target.checked)}
              />
              I can&apos;t add a reference yet (the question will be tagged &ldquo;needs-reference&rdquo;)
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Details</legend>
          <div className="row">
            <DetailSelect
              label="Location"
              noun="location"
              choices={detailChoices.locations}
              value={input.location}
              onChange={(v) => set("location", v)}
              tidy={tidyLocation}
            />
            <DetailSelect
              label="Exam"
              noun="exam"
              hint="Capital letters, numbers and hyphens, like PLAB-1."
              choices={detailChoices.exams}
              value={input.exam}
              onChange={(v) => set("exam", v)}
              tidy={tidyExam}
            />
          </div>
        </fieldset>

        <fieldset>
          <legend>{editing ? "Your edit" : "Credit and licence"}</legend>
          <div className="stack">
            {editing ? (
              <>
                <p className="small muted">Written by {input.author}. Your edit is recorded in the history.</p>
                <label className="row">
                  <input type="checkbox" checked={minor} onChange={(e) => setMinor(e.target.checked)} />
                  <span>
                    Minor edit <span className="muted small">(typos, wording or formatting; same options and answer)</span>
                  </span>
                </label>
                <label className="field">
                  <span>
                    What did you change? {minor && <span className="muted small">(optional for a minor edit)</span>}
                  </span>
                  <input
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    maxLength={300}
                    placeholder="e.g. Updated to the current guideline; fixed a typo in option C"
                  />
                </label>
              </>
            ) : (
              <fieldset className="stack">
                <legend className="visually-hidden">How to credit you</legend>
                <label className="row">
                  <input
                    type="radio"
                    name="credit"
                    value="username"
                    checked={input.credit === "username"}
                    onChange={() => set("credit", "username")}
                    disabled={!username}
                  />
                  <span>
                    Credit my username
                    {username ? (
                      <>
                        {" "}
                        (<strong>{username}</strong>)
                      </>
                    ) : (
                      <span className="muted small">
                        {" "}
                        (set a username on your <Link href="/account">Account</Link> page first)
                      </span>
                    )}
                  </span>
                </label>
                <label className="row">
                  <input
                    type="radio"
                    name="credit"
                    value="anonymous"
                    checked={input.credit === "anonymous"}
                    onChange={() => set("credit", "anonymous")}
                  />
                  Post anonymously
                </label>
              </fieldset>
            )}
            <label className="row confirm">
              <input
                type="checkbox"
                checked={input.originalWork}
                onChange={(e) => set("originalWork", e.target.checked)}
              />
              <span>{editing ? EDIT_CONFIRMATION : CONFIRMATION}</span>
            </label>
          </div>
        </fieldset>

        {(triedSubmit && problems.length > 0) || serverProblems.length > 0 ? (
          <div role="alert" className="notice notice-error">
            <strong>Please fix these before submitting:</strong>
            <ul>
              {[...(triedSubmit ? problems : []), ...serverProblems].map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {conflict && editQuestionId && <EditConflictNotice questionId={editQuestionId} input={input} />}

        <div className="row">
          <button type="submit" className="button button-large" disabled={pending}>
            {pending ? "Saving…" : editing ? "Save changes" : "Add to the bank"}
          </button>
          {/* 41.7: new questions only; an edit to a live question is saved as a version or not at all. */}
          {!editing && (
            <button
              type="button"
              className="button button-large button-secondary"
              onClick={onSaveDraft}
              disabled={savingDraft || pending}
            >
              {savingDraft ? "Saving draft…" : "Save draft"}
            </button>
          )}
        </div>
        {!editing && (
          <p role="status" className={`small ${draftNote?.error ? "field-error" : "muted"}`}>
            {draftNote ? draftNote.text : "Not finished? Save a draft to come back to it later. Drafts aren't in the bank."}
          </p>
        )}
      </form>

      {/* 41.3: focusable so keyboard users can scroll it, now that it scrolls on its own on wide screens. */}
      <aside className="submit-preview" aria-labelledby="preview-heading" tabIndex={0}>
        <h2 id="preview-heading">Preview</h2>
        <div className="card stack">
          {input.stem.trim() ? (
            <div className="stem">
              <Paragraphs text={input.stem} />
              {input.image && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- user images from our own storage bucket */}
                  <img src={input.image.url} alt={QUESTION_IMAGE_ALT} className="question-image" />
                  {previewImage ? (
                    <ImageCredit image={previewImage} />
                  ) : (
                    <p className="image-credit-line">The image credit appears here once it&apos;s filled in.</p>
                  )}
                </>
              )}
            </div>
          ) : (
            <p className="muted">Your question will appear here as you write it.</p>
          )}
          {filledOptions.length > 0 && (
            <ul className="options">
              {filledOptions.map((l, i) => (
                <li key={l} className="option-item">
                  <div className={`option${input.answer === l ? " option-answer" : ""}`}>
                    <span className="option-letter">{OPTION_LETTERS[i]}</span>
                    <span>{input.options[l]}</span>
                    {input.answer === l && (
                      <span className="option-mark">
                        <span aria-hidden="true">✓ </span>Answer
                      </span>
                    )}
                  </div>
                  {/* Under its option, as students see it after answering (26.5). */}
                  {previewReason(l) && (
                    <div className="option-reason small">
                      <Paragraphs text={previewReason(l)} references={previewReferences} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {input.explanation.trim() && (
            <div>
              <h3>Explanation</h3>
              <Paragraphs text={previewExplanation} optionLines references={previewReferences} />
            </div>
          )}
          {previewReferences.length > 0 && (
            <div>
              <h3>References</h3>
              <ReferenceList references={previewReferences} />
            </div>
          )}
        </div>
        <p className="muted small">
          {problems.length === 0
            ? "Ready to send."
            : `${problems.length} thing${problems.length === 1 ? "" : "s"} still to do.`}
        </p>
      </aside>
    </div>
  );
}
