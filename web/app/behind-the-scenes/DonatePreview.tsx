"use client";

import { useState } from "react";
import { DonateDialog } from "@/components/DonateDialog";
import { MILESTONE_EVERY } from "@/lib/donate/milestone";

/** Opens the real thank-you note, so it can be seen without answering 100 questions (36.1). */
export function DonatePreview() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="link-button" onClick={() => setOpen(true)}>
        See the note
      </button>
      {open && <DonateDialog count={MILESTONE_EVERY} onClose={() => setOpen(false)} />}
    </>
  );
}
