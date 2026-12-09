"use client";

import { useState } from "react";
import { MilestoneDialog } from "@/components/MilestoneDialog";
import { MILESTONE_EVERY, WRITE_PROMPT_EVERY, type MilestoneKind } from "@/lib/donate/milestone";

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
          kind={kind}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
