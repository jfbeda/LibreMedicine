import { NextResponse, type NextRequest } from "next/server";
import { buildMyDataFile, myDataFilename } from "@/lib/account/my-data";
import { IMAGE_BUCKET } from "@/lib/images/image";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

function plain(message: string, status: number) {
  return new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

/**
 * "Download my data" on the Account page (task 39.11): the signed-in person's own data
 * as a JSON file. my_data() (migration 0033) only ever returns the caller's data.
 */
export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return plain("Accounts aren't set up on this copy of the site.", 503);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return plain("Please log in, then try again from the Account page.", 401);

  const { data, error } = await supabase.rpc("my_data");
  if (error) {
    // PGRST202: migration 0033 hasn't been run yet.
    const message =
      error.code === "PGRST202"
        ? "Downloading your data isn't available yet. Please ask us for a copy instead (see the privacy notice)."
        : "Sorry, your data couldn't be gathered just now. Please try again in a minute.";
    return plain(message, error.code === "PGRST202" ? 503 : 500);
  }

  const now = new Date();
  const file = buildMyDataFile(
    data,
    now,
    request.nextUrl.origin,
    (path) => supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl,
  );
  return new NextResponse(JSON.stringify(file, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${myDataFilename(now)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
