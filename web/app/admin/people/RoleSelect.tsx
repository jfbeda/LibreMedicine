"use client";

import { useState, useTransition } from "react";
import { ASSIGNABLE_ROLES, type Role } from "@/lib/trust/rules";
import { setRole } from "./actions";

/** Role picker for one person. Saves as soon as it changes. */
export function RoleSelect({ userId, role, label }: { userId: string; role: Role; label: string }) {
  const [value, setValue] = useState<Role>(role);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <span className="row">
      <label className="visually-hidden" htmlFor={`role-${userId}`}>
        Role for {label}
      </label>
      <select
        id={`role-${userId}`}
        value={value}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as Role;
          const previous = value;
          setValue(next);
          setMessage(null);
          startTransition(async () => {
            const result = await setRole(userId, next);
            if (result.ok) setMessage("Saved");
            else {
              setValue(previous);
              setMessage(result.error);
            }
          });
        }}
      >
        {(ASSIGNABLE_ROLES.includes(value) ? ASSIGNABLE_ROLES : [value, ...ASSIGNABLE_ROLES]).map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      {message && (
        <span role="status" className="small muted">
          {message}
        </span>
      )}
    </span>
  );
}
