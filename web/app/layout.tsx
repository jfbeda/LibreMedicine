import type { Metadata, Viewport } from "next";
import { NotificationOpener } from "@/components/NotificationOpener";
import { OfflineSync } from "@/components/OfflineSync";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { HIDE_OPTIONS_SCRIPT } from "@/lib/questions/options-fold";
import "./globals.css";

export const metadata: Metadata = {
  title: "LibreMedicine",
  description: "A free, open, community-built medical question bank.",
};

/**
 * Phones (28.3): draw under the notch and the home bar ("cover") so the header's and
 * footer's backgrounds reach the screen edges; globals.css pads the content with
 * env(safe-area-inset-*) so nothing hides there. The browser bar matches the page.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        {/* 53.1: hide answer options before the page is drawn, if that setting is on (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: HIDE_OPTIONS_SCRIPT }} />
      </head>
      <body>
        <SiteHeader />
        <div className="site-main">{children}</div>
        <SiteFooter />
        <NotificationOpener />
        <OfflineSync />
      </body>
    </html>
  );
}
