import type { Metadata } from "next";
import { Suspense } from "react";
import { getMyRole } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import {
  REVIEWER_MIN_ACCEPTED,
  REVIEWER_MIN_REPORT_ACCURACY,
  REVIEWER_MIN_UPHELD_REPORTS,
  reportAccuracy,
  reviewerGaps,
  suggestReviewer,
  type Role,
} from "@/lib/trust/rules";
import { RoleSelect } from "./RoleSelect";

export const metadata: Metadata = { title: "People · LibreMedicine" };

type Row = {
  user_id: string;
  email: string;
  display_name: string | null;
  role: Role;
  joined: string;
  accepted_questions: number;
  upheld_reports: number;
  dismissed_reports: number;
};

async function People() {
  if ((await getMyRole()) !== "admin") return <p className="notice">This page is for admins.</p>;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("user_trust_stats");
  if (error || !data) {
    return <p className="notice">People can&apos;t be loaded right now. The database may still need setting up.</p>;
  }

  const rows = (data as Row[]).map((r) => {
    const stats = {
      acceptedQuestions: r.accepted_questions,
      upheldReports: r.upheld_reports,
      dismissedReports: r.dismissed_reports,
    };
    return { ...r, stats, suggested: suggestReviewer(r.role, stats), gaps: reviewerGaps(stats) };
  });
  const suggested = rows.filter((r) => r.suggested);

  return (
    <div className="stack">
      <p className="muted small reading">
        Contributors are credited automatically when a first question is accepted. Reviewers are never automatic: people
        are suggested here after {REVIEWER_MIN_ACCEPTED} accepted questions and {REVIEWER_MIN_UPHELD_REPORTS} upheld
        error reports, with at least {Math.round(REVIEWER_MIN_REPORT_ACCURACY * 100)}% of their reports upheld. You
        decide.
      </p>

      {suggested.length > 0 && (
        <p className="notice">
          <strong>Suggested as reviewers:</strong> {suggested.map((r) => r.display_name || r.email).join(", ")}
        </p>
      )}

      <div className="table-wrap">
        <table className="people">
          <thead>
            <tr>
              <th scope="col">Person</th>
              <th scope="col">Role</th>
              <th scope="col">Accepted questions</th>
              <th scope="col">Reports upheld</th>
              <th scope="col">Towards reviewer</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.user_id}>
                <td>
                  <div>{r.display_name || r.email}</div>
                  {r.display_name && <div className="muted small">{r.email}</div>}
                </td>
                <td>
                  <RoleSelect userId={r.user_id} role={r.role} label={r.display_name || r.email} />
                </td>
                <td>{r.accepted_questions}</td>
                <td>
                  {r.upheld_reports}
                  {r.upheld_reports + r.dismissed_reports > 0 && (
                    <span className="muted small"> ({Math.round(reportAccuracy(r.stats) * 100)}%)</span>
                  )}
                </td>
                <td className="small">
                  {r.role === "reviewer" || r.role === "admin"
                    ? "—"
                    : r.suggested
                      ? "Meets the bar"
                      : `Needs ${r.gaps.join(", ")}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PeoplePage() {
  return (
    <main className="container wide">
      <h1>People</h1>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <People />
      </Suspense>
    </main>
  );
}
