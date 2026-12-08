import Link from "next/link";
import type { ReactNode } from "react";
import { ui } from "@/components/ui";
import { legalMissing } from "./config";

/** Gabarit commun des pages légales. Affiche un bandeau tant que la configuration n'est pas complète. */
export function LegalPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  const draft = legalMissing().length > 0;
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <header className="grid gap-2">
        <Link href="/" className={ui.link}>Retour à l&apos;accueil</Link>
        <h1 className="text-3xl">{title}</h1>
        {updated && <p className="text-sm text-dim">{updated}</p>}
      </header>
      {draft && (
        <p data-testid="brouillon" role="note" className="rounded-2xl border border-warn/40 bg-warn/10 px-3 py-2 text-sm text-warn">
          Brouillon : des champs restent à compléter, et ce texte doit être relu par un juriste avant toute ouverture au public.
        </p>
      )}
      <div className="grid gap-5 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_section]:grid [&_section]:gap-2 [&_p]:text-dim [&_li]:text-dim">
        {children}
      </div>
    </main>
  );
}
