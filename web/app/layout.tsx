import type { Metadata } from "next";
import { Suspense } from "react";
import { BankProgress } from "@/components/BankProgress";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "LibreMedicine",
  description: "A free, open, community-built medical question bank.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB">
      <body>
        <SiteHeader />
        <Suspense fallback={null}>
          <BankProgress />
        </Suspense>
        <div className="site-main">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
