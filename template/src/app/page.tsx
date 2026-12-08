import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/auth/session";
import { Scene } from "@/components/Scene";
import { ui } from "@/components/ui";
import { APP_NAME } from "@/legal/config";

// Ce que le socle fournit réellement : la scène ne nomme rien d'autre. Les petits nœuds sont du décor.
const NODES = [
  { id: "comptes", label: "Comptes", x: 95, y: 205, size: 8 },
  { id: "donnees", label: "Données", x: 205, y: 120, size: 11 },
  { id: "paiement", label: "Paiement", x: 315, y: 190, size: 8 },
  { id: "a", x: 60, y: 110 }, { id: "b", x: 140, y: 55 }, { id: "c", x: 265, y: 50 }, { id: "d", x: 345, y: 95 },
  { id: "e", x: 160, y: 250 }, { id: "f", x: 255, y: 255 }, { id: "g", x: 35, y: 245 }, { id: "h", x: 370, y: 255 },
];
const LINKS: [string, string][] = [
  ["comptes", "donnees"], ["donnees", "paiement"],
  ["a", "comptes"], ["a", "b"], ["b", "donnees"], ["c", "donnees"], ["c", "d"], ["d", "paiement"],
  ["e", "comptes"], ["e", "donnees"], ["f", "donnees"], ["f", "paiement"], ["g", "comptes"], ["h", "paiement"], ["e", "f"],
];
const FACTS = [
  { label: "Comptes", text: "Adresse vérifiée, mot de passe oublié, tentatives limitées." },
  { label: "Données", text: "Isolées par utilisateur, exportables, supprimables." },
  { label: "Paiement", text: "Un abonnement, un plan gratuit limité." },
];

export default function Home() {
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 content-center gap-10 p-6 md:grid-cols-2 md:items-center">
      <div className="grid gap-6">
        <p className={ui.eyebrow}>Socle de l&apos;usine</p>
        <h1 className="text-5xl md:text-6xl">{APP_NAME}</h1>
        <p className="text-lg text-dim">Comptes, données isolées par utilisateur, paiement, tests.</p>
        {/* La session se lit à la requête : elle arrive derrière la frontière, le reste est statique. */}
        <Suspense fallback={<Actions signedIn={false} />}>
          <SessionActions />
        </Suspense>
      </div>
      <div className={`${ui.card} min-w-0`}>
        <Scene nodes={NODES} links={LINKS} caption="Trois briques reliées : comptes, données, paiement." />
      </div>
      <ul className="grid gap-4 md:col-span-2 md:grid-cols-3">
        {FACTS.map((fact) => (
          <li key={fact.label} className={ui.card}>
            <p className={ui.eyebrow}>{fact.label}</p>
            <p className="mt-3 text-dim">{fact.text}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

async function SessionActions() {
  return <Actions signedIn={Boolean(await getSession())} />;
}

function Actions({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return <Link href="/app" className={`${ui.primary} self-start justify-self-start`}>Ouvrir mon espace</Link>;
  }
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/inscription" className={ui.primary}>Créer un compte</Link>
      <Link href="/connexion" className={ui.secondary}>Se connecter</Link>
    </div>
  );
}
