import type { Metadata } from "next";
import { LegalLinks } from "@/components/LegalLinks";
import "./globals.css";

export const metadata: Metadata = {
  title: "Suivi Factures",
  description: "Le suivi d'encaissement des factures pour freelances.",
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
