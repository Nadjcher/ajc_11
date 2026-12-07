import type { Metadata } from "next";
import { QuotePreview } from "@/components/QuotePreview";

export const metadata: Metadata = { title: "Aperçu du devis — Devis Express" };

export default function Apercu() {
  return <QuotePreview />;
}
