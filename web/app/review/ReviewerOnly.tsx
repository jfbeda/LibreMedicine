import type { ReactNode } from "react";
import { getMyRole, isReviewerRole } from "@/lib/auth/user";

/** Shows its children only to reviewers and admins. Reads the session: use inside Suspense. */
export async function ReviewerOnly({ children }: { children: ReactNode }) {
  if (!isReviewerRole(await getMyRole())) {
    return <p className="notice">The review queue is for reviewers. An admin can make you a reviewer.</p>;
  }
  return <>{children}</>;
}
