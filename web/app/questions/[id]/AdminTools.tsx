import { DeleteQuestionButton } from "@/app/moderation/DeleteQuestionButton";
import { HideQuestionButton } from "@/app/moderation/HideQuestionButton";
import { getMyRole } from "@/lib/auth/user";

/** Admin-only controls on the question page (24.8: delete; 39.7: hide). Reads the session, so it renders inside Suspense. */
export async function AdminTools({ questionId }: { questionId: string }) {
  if ((await getMyRole()) !== "admin") return null;
  return (
    <div className="row small">
      <HideQuestionButton questionId={questionId} hide label="Hide question (admin)" goToModeration />
      <DeleteQuestionButton questionId={questionId} label="Delete question (admin)" goToModeration />
    </div>
  );
}
