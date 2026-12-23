import type { Metadata } from "next";
import Link from "next/link";
import { ApgarTool } from "./ApgarTool";

export const metadata: Metadata = {
  title: "APGAR score · LibreMedicine",
  description: "Practise working out APGAR scores, or score a newborn sign by sign.",
};

/** 43.2: the APGAR practice tool and scorer. Everything runs in the browser; nothing is saved. */
export default function ApgarPage() {
  return (
    <main className="container reading stack">
      <p className="small">
        <Link href="/resources">← Resources</Link>
      </p>
      <h1>APGAR score</h1>
      <p>
        A quick check of a newborn: Appearance, Pulse, Grimace, Activity and Respiration, each scored 0, 1 or 2, for a
        total out of 10. Practise on described babies, or score one sign by sign.
      </p>
      <p className="notice small">
        <strong>Draft, awaiting clinical review.</strong> The wording of the criteria differs a little between sources. A
        study aid, not for patient care.
      </p>
      <ApgarTool />
    </main>
  );
}
