import type { Metadata } from "next";
import Link from "next/link";
import { AbgTool } from "./AbgTool";

export const metadata: Metadata = {
  title: "Arterial blood gases (ABG) · LibreMedicine",
  description: "Practise interpreting arterial blood gases, or have one worked through step by step.",
};

/** 43.1: the ABG practice and interpretation tool. Everything runs in the browser; nothing is saved. */
export default function AbgPage() {
  return (
    <main className="container reading stack">
      <p className="small">
        <Link href="/resources">← Resources</Link>
      </p>
      <h1>Arterial blood gases (ABG)</h1>
      <p>
        Practise on made-up gases, or type in a gas to see it worked through: the pH, the primary problem, whether
        it&apos;s compensated as expected, the anion gap and oxygen.
      </p>
      <p className="notice small">
        <strong>Draft, awaiting clinical review.</strong> This uses the usual teaching rules of thumb, and reference
        ranges differ between labs. A study aid, not for patient care.
      </p>
      <AbgTool />
    </main>
  );
}
