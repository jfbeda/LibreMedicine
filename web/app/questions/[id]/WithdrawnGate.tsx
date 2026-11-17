import Link from "next/link";
import type { ReactNode } from "react";
import { getCommunityQuality } from "@/lib/quality/community";

/**
 * Shows the question unless the community has taken it out: open error reports from
 * several people, or consistently very low ratings. Then it shows a short notice
 * instead, with a way to improve it. Reads cached public data; render inside Suspense.
 */
export async function WithdrawnGate({ questionId, children }: { questionId: string; children: ReactNode }) {
  const community = await getCommunityQuality();
  if (community.withdrawn.has(questionId)) {
    return (
      <p className="notice reading">
        <strong>This question is being checked.</strong> Several people reported a possible error, so it&apos;s out of
        rotation until someone fixes it. <Link href={`/questions/${questionId}/edit`}>Fix it yourself</Link>.
      </p>
    );
  }
  if (community.visibility(questionId) === "hidden") {
    return (
      <p className="notice reading">
        <strong>This question has been hidden by low ratings.</strong> Many people rated it poorly, so it no longer
        comes up in practice. <Link href={`/questions/${questionId}/edit`}>Improve it</Link> and it can earn its place
        back.
      </p>
    );
  }
  return <>{children}</>;
}
