/**
 * Comments on questions (37.3, migration 0029). The rules here match the database's,
 * which checks them again.
 */

export const MAX_COMMENT_LENGTH = 2000;

export type QuestionComment = {
  id: number;
  body: string;
  createdAt: string;
  authorName: string;
  mine: boolean;
  canDelete: boolean;
};

/** The tidied comment, or an error message. */
export function parseComment(raw: string): { ok: true; body: string } | { ok: false; error: string } {
  const body = raw.trim();
  if (!body) return { ok: false, error: "Write your comment first." };
  if (body.length > MAX_COMMENT_LENGTH) {
    return { ok: false, error: `Keep your comment under ${MAX_COMMENT_LENGTH} characters.` };
  }
  return { ok: true, body };
}

/** The button under an answered question: "Add a comment" when there are none yet. */
export function commentsButtonLabel(count: number): string {
  if (count === 0) return "Add a comment";
  return `View comments (${count})`;
}

/** A row from question_comments_for() in the site's shape. */
export function toQuestionComment(row: {
  id: number;
  body: string;
  created_at: string;
  author_name: string;
  mine: boolean;
  can_delete: boolean;
}): QuestionComment {
  return {
    id: row.id,
    body: row.body,
    createdAt: row.created_at,
    authorName: row.author_name,
    mine: row.mine,
    canDelete: row.can_delete,
  };
}

/** The messages the comment functions raise on purpose; anything else gets a general message. */
const KNOWN_ERRORS = [
  "Please log in again.",
  "Write your comment first.",
  "Keep your comment under 2000 characters.",
  "That question no longer exists.",
  "You've written a lot of comments in the last hour. Please wait a little and try again.",
  "You can only delete your own comments.",
];

/** A database error as a message for the comments board. */
export function commentErrorMessage(error: { message?: string } | null | undefined, fallback: string): string {
  const message = error?.message ?? "";
  return KNOWN_ERRORS.includes(message) ? message : fallback;
}
