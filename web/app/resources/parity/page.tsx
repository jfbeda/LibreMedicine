import type { Metadata } from "next";
import Link from "next/link";
import { ParityTool } from "./ParityTool";

export const metadata: Metadata = {
  title: "Gravidity and parity (Beta) · LibreMedicine",
  description: "Practise working out gravidity and parity from an obstetric history, or work one out.",
};

/** 45.1: the gravidity and parity tool. Everything runs in the browser; nothing is saved. */
export default function ParityPage() {
  return (
    <main className="container reading stack">
      <p className="small">
        <Link href="/resources">← Resources</Link>
      </p>
      <h1>Gravidity and parity (Beta)</h1>
      <p>
        Written G P a+b. Gravida is every pregnancy, including this one. Parity is a+b: a, the pregnancies that ended at
        24 weeks or later (born alive or stillborn), and b, those that ended before 24 weeks. Twins count as one
        pregnancy and one birth.
      </p>
      <p className="small muted">
        Conventions differ, for example for a live birth before 24 weeks, for twins, and in countries that use 20 weeks.
        A study aid, not for patient care.
      </p>
      <ParityTool />
    </main>
  );
}
