"use client";

import { useEffect } from "react";
import { clearSavedSession } from "@/lib/practice/saved-session-store";

/** Reaching the results ends the session, so the header stops offering to resume it (26.4). */
export function ClearSavedSession() {
  useEffect(() => clearSavedSession(), []);
  return null;
}
