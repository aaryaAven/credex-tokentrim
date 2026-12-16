import type { Metadata } from "next";
import "./globals.css";

// Page title and description used by browsers and search engines.
// Rich share previews (Open Graph) arrive with shareable reports on Day 5.
export const metadata: Metadata = {
  title: "TokenTrim — See what your LLM bill should be",
  description:
    "Free LLM cost optimizer: enter your AI workload and find cheaper models, caching, and batch savings. No login.",
};

// The outer shell every page sits inside.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
