import type { ReactNode } from "react";
import { getWithdrawnIds } from "@/lib/moderation/status";

/**
 * Shows the question unless it's out of rotation after several error reports, in
 * which case it shows a short notice instead (design notes, rule 6). Reads the
 * database, so render it inside Suspense.
 */
export async function WithdrawnGate({ questionId, children }: { questionId: string; children: ReactNode }) {
  if ((await getWithdrawnIds()).has(questionId)) {
    return (
      <p className="notice reading">
        <strong>This question is being checked.</strong> Several people reported a possible error, so it&apos;s out of
        rotation until someone has checked and fixed it.
      </p>
    );
  }
  return <>{children}</>;
}
