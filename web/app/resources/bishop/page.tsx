import type { Metadata } from "next";
import Link from "next/link";
import { BishopTool } from "./BishopTool";

export const metadata: Metadata = {
  title: "Bishop's score · LibreMedicine",
  description: "Practise working out Bishop's scores before induction of labour, or score an examination.",
};

/** 43.3: the Bishop's score practice tool and scorer. Everything runs in the browser; nothing is saved. */
export default function BishopPage() {
  return (
    <main className="container reading stack">
      <p className="small">
        <Link href="/resources">← Resources</Link>
      </p>
      <h1>Bishop&apos;s score</h1>
      <p>
        How ready the cervix is for induction of labour, from five findings on vaginal examination: dilatation,
        length (or effacement), the station of the head, consistency and position. Practise on described
        examinations, or score one finding by finding.
      </p>
      <p className="notice small">
        <strong>Draft, awaiting clinical review.</strong> Versions of the score and the cut-off for
        &ldquo;favourable&rdquo; differ between sources and local guidelines. A study aid, not for patient care.
      </p>
      <BishopTool />
    </main>
  );
}
