import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getMyRole } from "@/lib/auth/user";
import { WITHDRAW_AT_REPORTERS } from "@/lib/moderation/flags";
import { questionsNeedingImageCredit } from "@/lib/images/credit";
import { getOpenReports } from "@/lib/moderation/reports";
import { getCommunityQuality } from "@/lib/quality/community";
import { getBank, getFileQuestions, getTagSynonyms } from "@/lib/questions/data";
import { createClient } from "@/lib/supabase/server";
import { DeleteQuestionButton, UndeleteButton } from "./DeleteQuestionButton";
import { isAutoTag, tagCounts } from "@/lib/questions/tags";
import { REPORT_REASONS } from "@/lib/reports/report";
import { ClearFlagsButton } from "./ClearFlagsButton";
import { HideQuestionButton } from "./HideQuestionButton";
import { KeepVisibleButton } from "./KeepVisibleButton";
import { MergeTagsForm } from "./MergeTagsForm";
import { ReportResolver } from "./ReportResolver";

export const metadata: Metadata = { title: "Moderation · LibreMedicine" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Europe/London" });

function preview(stem: string, max = 90): string {
  const flat = stem.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** Versions flagged as vandalism (39.9). Empty before migration 0031. */
async function getFlaggedEdits() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("flagged_edits");
  return error || !data ? [] : data;
}

/** Deleted questions with who deleted them and why (24.8). Empty before migration 0021. */
async function getDeletedList() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("deleted_question_list");
  return error || !data ? [] : data;
}

async function Moderation() {
  if ((await getMyRole()) !== "admin") return <p className="notice">This page is for admins.</p>;

  const [reports, bank, community, synonyms, deletedList, files, flaggedEdits] = await Promise.all([
    getOpenReports(),
    getBank(),
    getCommunityQuality(),
    getTagSynonyms(),
    getDeletedList(),
    getFileQuestions(),
    getFlaggedEdits(),
  ]);
  // Hidden by an admin (39.7): their text is only known if they're also files.
  const fileById = new Map(files.map((q) => [q.id, q]));
  const hiddenIds = [...bank.hidden].sort();
  const questions = bank.questions;
  const flaggedForDeletion = questions.filter((q) => q.tags.includes("flag-for-deletion"));
  const deletedById = new Map(bank.deleted.map((q) => [q.id, q]));
  // Every tag on any question (hidden-by-rating ones too), for the merge form's suggestions.
  const tags = tagCounts(questions).filter((t) => !isAutoTag(t.tag));
  const { ratings, withdrawn } = community;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const withdrawnQuestions = questions.filter((q) => withdrawn.has(q.id));
  const hiddenByRatings = questions.filter((q) => community.visibility(q.id) === "hidden");
  const shownLess = questions.filter((q) => community.visibility(q.id) === "less");
  const keptVisible = questions.filter((q) => community.keepVisible.has(q.id));
  const needCredit = questionsNeedingImageCredit(questions);
  const reasonLabel = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;

  return (
    <div className="stack">
      <p className="muted small reading">
        Questions go straight into the bank and anyone can improve them. This page is for what needs a person: error
        reports, questions taken out of rotation, questions sinking through low ratings, and deleting questions.
      </p>

      {withdrawnQuestions.length > 0 && (
        <section aria-labelledby="withdrawn">
          <h2 id="withdrawn">Out of rotation ({withdrawnQuestions.length})</h2>
          <p className="muted small">
            {WITHDRAW_AT_REPORTERS} or more people have open error reports on these. Fix the question, then close the
            reports below to bring it back.
          </p>
          <ul className="history">
            {withdrawnQuestions.map((q) => (
              <li key={q.id} className="row spread">
                <Link href={`/questions/${q.id}`}>{preview(q.stem, 70)}</Link>
                <span className="muted small">{q.id}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="reports">
        <h2 id="reports">Error reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="muted">No open reports.</p>
        ) : (
          <ul className="question-list">
            {reports.map((r) => {
              const q = byId.get(r.question_id);
              return (
                <li key={r.id} className="card stack">
                  <div className="row spread small">
                    <strong>{reasonLabel(r.reason)}</strong>
                    <span className="muted">{dateFormat.format(new Date(r.created_at))}</span>
                  </div>
                  <p className="submission-stem">
                    {q ? <Link href={`/questions/${q.id}`}>{preview(q.stem, 80)}</Link> : r.question_id}
                  </p>
                  <blockquote className="reviewer-comment">{r.details}</blockquote>
                  {r.source && <p className="small">Source given: {r.source}</p>}
                  <ReportResolver reportId={r.id} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {hiddenByRatings.length > 0 && (
        <section aria-labelledby="hidden">
          <h2 id="hidden">Hidden by low ratings ({hiddenByRatings.length})</h2>
          <ul className="history">
            {hiddenByRatings.map((q) => {
              const r = ratings.get(q.id)!;
              return (
                <li key={q.id} className="row spread">
                  <Link href={`/questions/${q.id}`}>{preview(q.stem, 60)}</Link>
                  <span className="row small">
                    <span className="muted">
                      {r.meanStars.toFixed(1)}★ from {r.count}
                    </span>
                    <KeepVisibleButton questionId={q.id} keep />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {shownLess.length > 0 && (
        <section aria-labelledby="less">
          <h2 id="less">Shown less often: worth rewriting ({shownLess.length})</h2>
          <ul className="history">
            {shownLess.map((q) => {
              const r = ratings.get(q.id)!;
              return (
                <li key={q.id} className="row spread">
                  <Link href={`/questions/${q.id}/edit`}>{preview(q.stem, 70)}</Link>
                  <span className="muted small">
                    {r.meanStars.toFixed(1)}★ from {r.count}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {keptVisible.length > 0 && (
        <section aria-labelledby="kept">
          <h2 id="kept">Kept visible by an admin ({keptVisible.length})</h2>
          <ul className="history">
            {keptVisible.map((q) => (
              <li key={q.id} className="row spread">
                <Link href={`/questions/${q.id}`}>{preview(q.stem, 70)}</Link>
                <KeepVisibleButton questionId={q.id} keep={false} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {needCredit.length > 0 && (
        <section aria-labelledby="need-credit">
          <h2 id="need-credit">Images without a credit ({needCredit.length})</h2>
          <p className="muted small reading">
            These images were added before image credits were required. Edit the question to add the credit (who made
            it, where it came from and its licence), or remove the image if no credit can be found.
          </p>
          <ul className="history">
            {needCredit.map((q) => (
              <li key={q.id} className="row spread">
                <Link href={`/questions/${q.id}`}>{preview(q.stem, 60)}</Link>
                <Link href={`/questions/${q.id}/edit#section-stem`} className="small">
                  Add the credit<span className="visually-hidden"> for {q.id}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {flaggedForDeletion.length > 0 && (
        <section aria-labelledby="flagged">
          <h2 id="flagged">Flagged for deletion ({flaggedForDeletion.length})</h2>
          <p className="muted small reading">
            Someone tagged these flag-for-deletion. Check each one, then delete it or remove the tag. The tag isn&apos;t
            shown in any tag list.
          </p>
          <ul className="history">
            {flaggedForDeletion.map((q) => (
              <li key={q.id} className="row spread">
                <Link href={`/questions/${q.id}`}>{preview(q.stem, 60)}</Link>
                <DeleteQuestionButton questionId={q.id} label="Delete" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {flaggedEdits.length > 0 && (
        <section aria-labelledby="flagged-edits">
          <h2 id="flagged-edits">Edits flagged as vandalism ({flaggedEdits.length})</h2>
          <p className="muted small reading">
            Check the change in the question&apos;s history (&ldquo;What changed&rdquo;), restore the version before it if
            it&apos;s vandalism, then clear the flags.
          </p>
          <ul className="history">
            {flaggedEdits.map((f) => (
              <li key={`${f.question_id}-${f.version}`} className="stack">
                <span className="row spread">
                  <span>
                    <Link href={`/questions/${f.question_id}/history`}>
                      {byId.get(f.question_id) ? preview(byId.get(f.question_id)!.stem, 60) : f.question_id}
                    </Link>{" "}
                    <span className="muted small">· version {f.version}{f.version === f.current_version && " (current)"}</span>
                  </span>
                  <ClearFlagsButton questionId={f.question_id} version={f.version} />
                </span>
                <span className="muted small">
                  Flagged by {f.flags} {Number(f.flags) === 1 ? "person" : "people"} · edit by {f.editor_name},{" "}
                  {dateFormat.format(new Date(f.edited_at))}
                  {f.summary && <> · &ldquo;{f.summary}&rdquo;</>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {hiddenIds.length > 0 && (
        <section aria-labelledby="hidden-title" id="hidden">
          <h2 id="hidden-title">Hidden ({hiddenIds.length})</h2>
          <p className="muted small reading">
            Hidden by an admin: out of practice, lists and their own page, with their history, answers and ratings kept.
          </p>
          <ul className="history">
            {hiddenIds.map((id) => (
              <li key={id} className="row spread">
                <span>
                  {fileById.get(id) ? preview(fileById.get(id)!.stem, 60) : id}{" "}
                  <span className="muted small">· {id}</span>
                </span>
                <HideQuestionButton questionId={id} hide={false} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {deletedList.length > 0 && (
        <section aria-labelledby="deleted">
          <h2 id="deleted">Deleted ({deletedList.length})</h2>
          <p className="muted small reading">
            Deleted questions appear nowhere else, but their answers, ratings and history are kept. Undo brings one back
            as it was.
          </p>
          <ul className="history">
            {deletedList.map((d) => {
              const q = deletedById.get(d.question_id);
              return (
                <li key={d.question_id} className="stack">
                  <span className="row spread">
                    <span>{q ? preview(q.stem, 60) : d.question_id}</span>
                    <UndeleteButton questionId={d.question_id} />
                  </span>
                  <span className="muted small">
                    {d.question_id} · deleted by {d.deleted_by_name}, {dateFormat.format(new Date(d.deleted_at))}
                    {d.reason && <> · &ldquo;{d.reason}&rdquo;</>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="merge-tags" className="stack">
        <h2 id="merge-tags">Merge tags</h2>
        <p className="muted small reading">
          When two tags mean the same thing (for example af and atrial-fibrillation), merge one into the other. Every
          question with the old tag gets the kept one, saved as a new version, and the editor suggests the kept tag when
          someone types the old one.
        </p>
        <MergeTagsForm tags={tags} />
        {synonyms.length > 0 && (
          <details>
            <summary className="small">Merged so far ({synonyms.length})</summary>
            <ul className="small">
              {synonyms.map((s) => (
                <li key={s.from}>
                  {s.from} → <Link href={`/topics/${s.to}`}>{s.to}</Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}

export default function ModerationPage() {
  return (
    <main className="container">
      <h1>Moderation</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Moderation />
      </Suspense>
    </main>
  );
}
