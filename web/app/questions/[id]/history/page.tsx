import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { getQuestion } from "@/lib/questions/data";
import { versionChanges } from "@/lib/questions/diff";
import { canRestore, restoreSummary } from "@/lib/questions/restore";
import { restoreForAll } from "@/lib/questions/restore-db";
import type { Question } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";
import { RemoveImageButton } from "./RemoveImageButton";
import { RevertButton } from "./RevertButton";
import { FlagEditButton } from "./FlagEditButton";
import { VersionChanges } from "./VersionChanges";

export const metadata: Metadata = { title: "Question history · LibreMedicine" };

type Params = Promise<{ id: string }>;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});

function preview(text: string, max = 160): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

async function History({ params }: { params: Params }) {
  const { id } = await params;
  const question = await getQuestion(id);
  const supabase = await createClient();
  const [{ data, error }, role, user, forAll, myFlags] = await Promise.all([
    supabase.rpc("question_history", { p_id: id }),
    getMyRole(),
    getCurrentUser(),
    restoreForAll(supabase),
    // Versions this person has flagged (39.9); null before migration 0031, so no flag buttons.
    supabase.rpc("my_edit_flags", { p_question_id: id }),
  ]);
  const flaggedByMe = myFlags.error ? null : new Set(myFlags.data ?? []);
  // Anyone signed in can restore once migration 0015 has run; before that, admins only (21.5).
  const mayRestore = canRestore({ signedIn: Boolean(user), admin: role === "admin" }, forAll);

  if (error) {
    return (
      <p className="notice">The history can&apos;t be loaded right now. The database may still need setting up.</p>
    );
  }

  return (
    <div className="stack">
      <p className="small">
        {question && <Link href={`/questions/${id}`}>← Back to the question</Link>}
        {question && " · "}
        {question && <Link href={`/questions/${id}/edit`}>Edit</Link>}
      </p>
      {role === "admin" && question?.image && <RemoveImageButton questionId={id} />}
      {!data || data.length === 0 ? (
        <p className="muted">No edits yet. {question ? "This is the original version from the question files." : ""}</p>
      ) : (
        <ol className="question-list">
          {data.map((v, i) => {
            const content = v.content as unknown as Question;
            return (
              <li key={v.version} className="card stack">
                <div className="row spread small">
                  <strong>
                    Version {v.version}
                    {i === 0 && " (current)"}
                    {v.minor && (
                      <>
                        {" "}
                        <span className="badge badge-unreviewed">Minor edit</span>
                      </>
                    )}
                  </strong>
                  <span className="muted">
                    {v.editor_name} · {dateFormat.format(new Date(v.created_at))}
                  </span>
                </div>
                {v.summary && <p className="submission-stem">{v.summary}</p>}
                {/* What changed since the version before (39.8); the oldest has nothing to compare with. */}
                {data[i + 1] && (
                  <details>
                    <summary className="small">What changed</summary>
                    <VersionChanges
                      changes={versionChanges(
                        data[i + 1].content as unknown as Partial<Question>,
                        content as Partial<Question>,
                      )}
                    />
                  </details>
                )}
                <details>
                  <summary className="small">Show this version</summary>
                  <p className="small">{preview(content.stem ?? "")}</p>
                  <p className="small muted">Answer: {content.answer}</p>
                  {/* Images aren't shown here: a replaced image's file is deleted, so it would be broken. */}
                  {content.image && (
                    <p className="small muted">
                      {content.image.url === question?.image?.url
                        ? "With the current image."
                        : "With an image that has since been replaced or removed."}
                    </p>
                  )}
                </details>
                {/* Any edit can be flagged; the first version is the question as written, so it isn't an edit. */}
                {user && flaggedByMe && data[i + 1] && (
                  <FlagEditButton questionId={id} version={v.version} flagged={flaggedByMe.has(v.version)} />
                )}
                {mayRestore && i > 0 && (
                  <RevertButton
                    questionId={id}
                    version={v.version}
                    baseVersion={data[0].version}
                    defaultSummary={restoreSummary(v.created_at)}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default function QuestionHistoryPage({ params }: { params: Params }) {
  return (
    <main className="container">
      <h1>Question history</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <History params={params} />
      </Suspense>
    </main>
  );
}
