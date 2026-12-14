import type { Metadata, Viewport } from "next";
import "./globals.css";
import { EARLY_BOOT_SCRIPT } from "@/lib/early";
import { SETTINGS_BOOT_SCRIPT } from "@/lib/settings";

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
    // Reading settings are applied to <html> before React loads, so the browser may add attributes React didn't render
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SETTINGS_BOOT_SCRIPT + EARLY_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
