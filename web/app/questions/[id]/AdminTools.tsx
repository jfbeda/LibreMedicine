import { DeleteQuestionButton } from "@/app/moderation/DeleteQuestionButton";
import { getMyRole } from "@/lib/auth/user";

/** Admin-only controls on the question page (24.8: delete). Reads the session, so it renders inside Suspense. */
export async function AdminTools({ questionId }: { questionId: string }) {
  if ((await getMyRole()) !== "admin") return null;
  return (
    <div className="small">
      <DeleteQuestionButton questionId={questionId} label="Delete question (admin)" goToModeration />
    </div>
  );
}
