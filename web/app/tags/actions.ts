"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/user";
import { isAutoTag, TAG_PATTERN } from "@/lib/questions/tags";
import { createClient } from "@/lib/supabase/server";

export type FollowResult = { ok: true; following: boolean } | { ok: false; error: string };

/** Follow or unfollow a tag for the signed-in user (task 20.8). Follows are private. */
export async function setTagFollow(tag: string, follow: boolean): Promise<FollowResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in again." };
  if (!TAG_PATTERN.test(tag) || isAutoTag(tag)) return { ok: false, error: "This tag can't be followed." };
  const supabase = await createClient();
  const { error } = follow
    ? await supabase.from("tag_follows").upsert({ tag }, { onConflict: "user_id,tag", ignoreDuplicates: true })
    : await supabase.from("tag_follows").delete().eq("tag", tag);
  if (error) {
    console.error("Could not change follow:", error.message);
    return {
      ok: false,
      error: follow ? "That tag couldn't be followed (you can follow up to 50)." : "That tag couldn't be unfollowed.",
    };
  }
  revalidatePath("/account");
  return { ok: true, following: follow };
}
