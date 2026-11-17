import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LibreMedicine",
  description:
    "A free, open, community-built medical question bank. Early draft: questions are not yet clinically reviewed.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
