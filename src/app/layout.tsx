import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Teach Tobi: don't study it, teach it",
  description:
    "Explain any topic to Tobi, an AI classmate who doesn't get it yet. Catch his mistakes and find out what you really understand.",
};

export const viewport: Viewport = {
  themeColor: "#5b3fd9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
