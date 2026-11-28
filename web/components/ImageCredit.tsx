import { creditLine, isLegacyImage, type LegacyQuestionImage, type QuestionImage } from "@/lib/images/credit";

/**
 * The small credit line under a question's image (task 21.3), e.g.
 * "Image: “Chest X-ray” by Jane Doe, CC BY-SA 4.0, via Wikimedia Commons (cropped)",
 * linking to the source and the licence. An image saved before credits existed
 * shows a note asking editors to add one.
 */
export function ImageCredit({ image }: { image: QuestionImage | LegacyQuestionImage }) {
  if (isLegacyImage(image)) {
    return (
      <p className="image-credit-line">
        The credit for this image is missing. If you know who made it and its licence, please edit the question to
        add it.
      </p>
    );
  }
  const c = creditLine(image);
  return (
    <p className="image-credit-line">
      Image: {c.title && <>&ldquo;{c.title}&rdquo; by </>}
      {c.author}, <a href={c.licence.url}>{c.licence.label}</a>
      {c.ownWork && " (own work)"}
      {c.source && (
        <>
          , via <a href={c.source.url}>{c.source.name}</a>
        </>
      )}
      {c.changes && ` (${c.changes})`}
    </p>
  );
}
