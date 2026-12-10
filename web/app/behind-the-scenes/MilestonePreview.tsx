"use client";

import { useState } from "react";
import { MilestoneDialog } from "@/components/MilestoneDialog";
import { MILESTONE_EVERY, WRITE_PROMPT_EVERY, type MilestoneKind } from "@/lib/donate/milestone";

const EXAMPLE_TOTAL_ANSWERS = 134;

/** Opens a real milestone note, so it can be seen without answering the questions (36.1). */
export function MilestonePreview({ kind, children }: { kind: MilestoneKind; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="link-button" onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <MilestoneDialog
          count={kind === "donate" ? MILESTONE_EVERY : WRITE_PROMPT_EVERY}
          // An example total for the preview (39.1); the real note uses the person's own count.
          totalAnswers={kind === "donate" ? EXAMPLE_TOTAL_ANSWERS : undefined}
          kind={kind}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
