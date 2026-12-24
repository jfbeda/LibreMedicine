import { permanentRedirect } from "next/navigation";

/**
 * The Topics page was folded into the Tags page (52.1), the one list of tags. Old links and
 * bookmarks land there. Each tag's own page stays at /topics/<tag>, so shared links still work.
 */
export default function TopicsPage() {
  permanentRedirect("/tags");
}
