"use server";

import { revalidatePath } from "next/cache";
import { suspendProblem } from "@/lib/auth/suspension";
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

export type SuspendResult = { ok: true; suspended: boolean } | { ok: false; error: string };

/**
 * Admins suspend or unsuspend someone (task 32.4). A suspended account can still sign in
 * and practise, but can't add or change anything public. The database checks again.
 */
export async function setSuspended(userId: string, suspend: boolean): Promise<SuspendResult> {
  const me = await getCurrentUser();
  if (!me || (await getMyRole()) !== "admin") return { ok: false, error: "Only admins can suspend people." };

  const supabase = await createClient();
  const { data: target } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  const problem = suspendProblem({ actorId: me.id, targetId: target ? userId : "", targetRole: target?.role ?? "", suspend });
  if (problem) return { ok: false, error: problem };

  const { error } = await supabase.rpc("set_user_suspended", { p_user: userId, p_suspended: suspend });
  if (error) {
    console.error("Could not change suspension:", error.message);
    return { ok: false, error: suspend ? "They couldn't be suspended." : "They couldn't be unsuspended." };
  }
  revalidatePath("/admin/people");
  return { ok: true, suspended: suspend };
}
