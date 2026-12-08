import type { Metadata } from "next";
import { LegalLinks } from "@/components/LegalLinks";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mon SaaS",
  description: "Socle de l'usine à SaaS.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <LegalLinks />
      </body>
    </html>
  );
}
