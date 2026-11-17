"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, getMyRole } from "@/lib/auth/user";
import { canChangeRole, type Role } from "@/lib/trust/rules";
import { createClient } from "@/lib/supabase/server";

export type RoleResult = { ok: true } | { ok: false; error: string };

/** Admins change a user's role. The database also enforces admin-only role changes. */
export async function setRole(userId: string, role: string): Promise<RoleResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can change roles." };
  const problem = canChangeRole({ actorId: me.id, targetId: userId, targetRole: role });
  if (problem) return { ok: false, error: problem };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("profiles")
    .update({ role: role as Role }, { count: "exact" })
    .eq("id", userId);
  if (error || !count) {
    console.error("Could not change role:", error?.message);
    return { ok: false, error: "The role couldn't be changed." };
  }
  revalidatePath("/admin/people");
  return { ok: true };
}
