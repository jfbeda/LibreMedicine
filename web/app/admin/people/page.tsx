import type { Metadata } from "next";
import { Suspense } from "react";
import { getMyRole } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/trust/rules";
import { RoleSelect } from "./RoleSelect";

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

  return (
    <div className="stack">
      <p className="muted small reading">
        Every signed-in user can write and edit questions. Admins can see error reports on the Moderation page and
        change roles here.
      </p>
      <div className="table-wrap">
        <table className="people">
          <thead>
            <tr>
              <th scope="col">Person</th>
              <th scope="col">Joined</th>
              <th scope="col">Role</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => {
              const label = r.display_name || r.email;
              return (
                <tr key={r.user_id}>
                  <td>
                    <div>{label}</div>
                    {r.display_name && <div className="muted small">{r.email}</div>}
                  </td>
                  <td className="small">{dateFormat.format(new Date(r.joined))}</td>
                  <td>
                    <RoleSelect userId={r.user_id} role={r.role as Role} label={label} />
                  </td>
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
