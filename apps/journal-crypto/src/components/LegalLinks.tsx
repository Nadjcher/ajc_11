import Link from "next/link";

/** Pied de page commun : les pages légales doivent être accessibles depuis toutes les pages. */
export function LegalLinks() {
  return (
    <footer className="mx-auto w-full max-w-2xl px-6 py-4 text-sm text-stone-700">
      <nav aria-label="Informations légales" className="flex flex-wrap gap-x-4 gap-y-1">
        <Link href="/mentions-legales" className="underline underline-offset-2">Mentions légales</Link>
        <Link href="/cgu" className="underline underline-offset-2">Conditions générales</Link>
        <Link href="/confidentialite" className="underline underline-offset-2">Confidentialité</Link>
      </nav>
    </footer>
  );
}
