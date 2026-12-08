import Link from "next/link";

/** Pied de page commun : les pages légales doivent être accessibles depuis toutes les pages. */
export function LegalLinks() {
  return (
    <footer className="mx-auto w-full max-w-5xl px-6 py-6 text-sm text-dim">
      <nav aria-label="Informations légales" className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        <Link href="/mentions-legales" className="underline underline-offset-2">Mentions légales</Link>
        <Link href="/cgu" className="underline underline-offset-2">Conditions générales</Link>
        <Link href="/confidentialite" className="underline underline-offset-2">Confidentialité</Link>
      </nav>
    </footer>
  );
}
