import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Journal Crypto",
  description: "Le journal de trading des débutants en crypto.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
