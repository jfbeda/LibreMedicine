import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/trust/rules";
import { RoleSelect } from "./RoleSelect";
import { SuspendButton } from "./SuspendButton";
import { visibleEmail } from "@/lib/auth/no-email";

export const metadata: Metadata = { title: "People · LibreMedicine" };

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/London",
});

async function People() {
  if ((await getMyRole()) !== "admin") return <p className="notice">This page is for admins.</p>;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("user_trust_stats");
  if (error || !data) {
    return <p className="notice">People can&apos;t be loaded right now. The database may still need setting up.</p>;
  }
  // Suspensions need migration 0025; until it has run, the column doesn't exist and the buttons are hidden.
  const { data: suspendedRows, error: suspendedError } = await supabase
    .from("profiles")
    .select("id")
    .not("suspended_at", "is", null);
  const canSuspend = !suspendedError;
  const suspendedIds = new Set((suspendedRows ?? []).map((r) => r.id));
  const me = await getCurrentUser();

  return (
    <div className="stack">
      <p className="muted small reading">
        Every signed-in user can write and edit questions. Admins can see error reports on the Moderation page and
        change roles here. Suspending someone stops them writing, editing, rating, reporting and sending feedback;
        they can still sign in and practise.
      </p>
      {!canSuspend && (
        <p className="notice small">Suspending people needs migration 0025 to be run on the database.</p>
      )}
      <div className="table-wrap">
        <table className="people">
          <thead>
            <tr>
              <th scope="col">Person</th>
              <th scope="col">Joined</th>
              <th scope="col">Role</th>
              {canSuspend && <th scope="col">Account</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((r) => {
              // An account made without an email (39.13) has a placeholder address: not shown.
              const email = visibleEmail(r.email) ?? "(no email)";
              const label = r.display_name || email;
              return (
                <tr key={r.user_id}>
                  <td>
                    <div>{label}</div>
                    {r.display_name && <div className="muted small">{email}</div>}
                  </td>
                  <td className="small">{dateFormat.format(new Date(r.joined))}</td>
                  <td>
                    <RoleSelect userId={r.user_id} role={r.role as Role} label={label} />
                  </td>
                  {canSuspend && (
                    <td>
                      {r.role === "admin" || r.user_id === me?.id ? (
                        <span className="muted small">{r.user_id === me?.id ? "You" : "Admin"}</span>
                      ) : (
                        <SuspendButton userId={r.user_id} label={label} suspended={suspendedIds.has(r.user_id)} />
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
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
