/**
 * Roles. The bank has no review step: every signed-in user can write and (from
 * task 16.3) edit questions. Admins handle moderation (error reports, spam) and
 * roles. The database still has "contributor" and "reviewer" values from the
 * earlier model; the app treats them like "user" for now.
 */

export const ROLES = ["user", "contributor", "reviewer", "admin"] as const;
export type Role = (typeof ROLES)[number];

/** Roles an admin can set from the People page. */
export const ASSIGNABLE_ROLES: Role[] = ["user", "admin"];

/** Whether an admin may set `targetRole` on a user. Admins can't demote themselves (no lock-out). */
export function canChangeRole(opts: { actorId: string; targetId: string; targetRole: string }): string | null {
  if (!ROLES.includes(opts.targetRole as Role)) return "That isn't a valid role.";
  if (opts.actorId === opts.targetId && opts.targetRole !== "admin") {
    return "You can't remove your own admin role. Ask another admin.";
  }
  return null;
}
