import Link from "next/link";

/**
 * A quiet nudge for signed-in people without a username (accounts made before 26.1,
 * or before migration 0022 was run). Renders nothing once they have one.
 * `onAccountPage` drops the link, since the form is right below.
 */
export function UsernamePrompt({ username, onAccountPage = false }: { username: string | null; onAccountPage?: boolean }) {
  if (username) return null;
  return (
    <p className="notice">
      You haven&apos;t chosen a username yet.{" "}
      {onAccountPage ? (
        "Choose one below. "
      ) : (
        <>
          <Link href="/account">Choose one on your Account page</Link>.{" "}
        </>
      )}
      It&apos;s only shown if you choose to be credited for a question.
    </p>
  );
}
