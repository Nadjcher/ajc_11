import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/auth/session";
import { Scene } from "@/components/Scene";
import { ui } from "@/components/ui";
import { FREE_INVOICE_LIMIT } from "@/features/billing/plan";
import { legal } from "@/legal/config";

export const metadata: Metadata = {
  title: { absolute: "Suivi Factures — le suivi d'encaissement des freelances" },
  description: `Enregistrez vos factures émises, voyez ce qui est en attente ou en retard, et copiez un texte de relance prêt à envoyer. Gratuit jusqu'à ${FREE_INVOICE_LIMIT} factures.`,
};

// Chaque bénéfice correspond à une fonction livrée : rien n'est promis que l'app ne fasse pas.
const benefits = [
  {
    title: "Vos factures émises, au même endroit",
    text: "Client, numéro, montant, date d'émission, date d'échéance : une facture s'enregistre en quelques secondes, et se marque encaissée le jour où le paiement arrive.",
  },
  {
    title: "En attente ou en retard, d'un coup d'œil",
    text: "Le total en attente et le total en retard s'affichent en tête. Le statut de chaque facture se déduit de ses dates, avec le nombre de jours de retard : vous n'avez rien à mettre à jour.",
  },
  {
    title: "Un texte de relance prêt à copier",
    text: "Pour une facture en retard, un message complet avec le numéro, le montant et l'échéance. Deux tons : rappel courtois ou relance ferme. Vous copiez, vous collez dans votre messagerie.",
  },
];

const steps = [
  "Vous émettez votre facture comme d'habitude, avec votre outil ou votre modèle.",
  "Vous l'enregistrez ici : client, numéro, montant, échéance.",
  "Le jour où elle passe en retard, vous copiez le texte de relance et vous l'envoyez.",
];

const limits = [
  "Il n'émet pas de factures : pas de PDF, pas de numérotation, pas de mentions légales.",
  "Il n'envoie pas la relance : vous la copiez et l'envoyez de votre propre messagerie.",
  "Il ne se connecte pas à votre banque : c'est vous qui marquez une facture encaissée.",
  "Il ne gère ni la TVA, ni les acomptes, ni les paiements partiels, ni les autres devises que l'euro.",
  "Le texte de relance est un modèle de courrier. Ce n'est pas une mise en demeure formelle et il ne remplace pas un conseil juridique.",
];

const questions = [
  {
    q: "J'ai déjà un logiciel de facturation.",
    a: "S'il suit vos paiements et que vous le consultez, gardez-le. Suivi Factures s'adresse à ceux qui facturent depuis un modèle de document ou l'outil de leur client, et qui suivent leurs encaissements de tête ou dans un tableur.",
  },
  {
    q: "Qui voit mes factures et le nom de mes clients ?",
    a: "Aucun autre utilisateur. Rien n'est public ni partagé ; les données sont hébergées chez nos prestataires techniques, listés dans la politique de confidentialité, et vous pouvez les exporter ou les supprimer depuis votre compte.",
  },
  {
    q: "Mes clients reçoivent-ils quelque chose ?",
    a: "Non. L'app n'envoie aucun message à vos clients et ne connaît pas leur adresse.",
  },
  {
    q: "Puis-je modifier le texte de relance ?",
    a: "Oui, une fois collé dans votre messagerie. Dans l'app, le texte est le même pour les mêmes données : vous savez toujours ce que vous copiez.",
  },
  {
    q: "Et si j'arrête de payer ?",
    a: `Vos factures restent visibles. Vous ne pouvez plus en ajouter tant que vous en avez ${FREE_INVOICE_LIMIT} ou plus.`,
  },
];

const section = "grid gap-5";
const h2 = "text-3xl";

// La scène ne nomme que ce que l'app fait : une facture enregistrée, son retard, la relance. Les petits nœuds sont du décor.
const NODES = [
  { id: "facture", label: "Facture", x: 95, y: 205, size: 8 },
  { id: "retard", label: "En retard", x: 205, y: 120, size: 8 },
  { id: "relance", label: "Relance", x: 315, y: 190, size: 11 },
  { id: "a", x: 60, y: 110 }, { id: "b", x: 140, y: 55 }, { id: "c", x: 265, y: 50 }, { id: "d", x: 345, y: 95 },
  { id: "e", x: 160, y: 250 }, { id: "f", x: 255, y: 255 }, { id: "g", x: 35, y: 245 }, { id: "h", x: 370, y: 255 },
];
const LINKS: [string, string][] = [
  ["facture", "retard"], ["retard", "relance"],
  ["a", "facture"], ["a", "b"], ["b", "retard"], ["c", "retard"], ["c", "d"], ["d", "relance"],
  ["e", "facture"], ["e", "relance"], ["f", "relance"], ["g", "facture"], ["h", "relance"], ["e", "f"],
];

export default function Home() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-20 p-6 py-12">
        <header className="grid gap-10 md:grid-cols-2 md:items-center">
          <div className="grid gap-6">
            <p className={ui.eyebrow}>Suivi Factures</p>
            <h1 className="text-4xl sm:text-5xl">Voyez en un coup d&apos;œil qui vous doit de l&apos;argent, et relancez en un copier-coller.</h1>
            <p className="text-lg text-dim">
              Le suivi d&apos;encaissement des freelances qui facturent seuls : vos factures émises, ce qui est en attente,
              ce qui est en retard, et le texte de relance déjà écrit.
            </p>
            {/* La session se lit à la requête : elle arrive derrière la frontière, le reste est statique. */}
            <Suspense fallback={<Actions signedIn={false} />}>
              <SessionActions />
            </Suspense>
          </div>
          <div className={`${ui.card} min-w-0`}>
            <Scene nodes={NODES} links={LINKS} caption="Une facture enregistrée, son retard repéré, puis la relance." />
          </div>
        </header>

        <section className={section} aria-labelledby="benefices">
          <h2 id="benefices" className={h2}>Ce que vous y gagnez</h2>
          <ul data-testid="fonctions" className="grid gap-5 md:grid-cols-3">
            {benefits.map((benefit) => (
              <li key={benefit.title} className={ui.card}>
                <h3 className="font-semibold">{benefit.title}</h3>
                <p className="mt-2 text-dim">{benefit.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={section} aria-labelledby="etapes">
          <h2 id="etapes" className={h2}>Comment ça marche</h2>
          <ol className="grid list-decimal gap-2 pl-5 text-dim">
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>

        <section className={section} aria-labelledby="limites">
          <h2 id="limites" className={h2}>Ce que Suivi Factures ne fait pas</h2>
          <p className="text-dim">Autant le savoir avant de commencer.</p>
          <ul data-testid="limites" className="grid list-disc gap-2 pl-5 text-dim">
            {limits.map((limit) => <li key={limit}>{limit}</li>)}
          </ul>
        </section>

        <section className={section} aria-labelledby="prix">
          <h2 id="prix" className={h2}>Prix</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div data-testid="offre-gratuite" className={`${ui.card} grid gap-2`}>
              <h3 className="font-semibold">Gratuit</h3>
              <p className="font-display text-4xl">0 €</p>
              <p className="text-dim">Jusqu&apos;à {FREE_INVOICE_LIMIT} factures, toutes les fonctions. Sans carte bancaire.</p>
            </div>
            <div data-testid="offre-pro" className={`${ui.card} grid gap-2 border-neon/50`}>
              <h3 className="font-semibold">Pro</h3>
              {/* Le prix affiché est celui des conditions générales : une seule source. */}
              <p className="font-display text-4xl">{legal.price}</p>
              <p className="text-dim">Factures illimitées. Résiliable à tout moment ; vos factures restent visibles.</p>
            </div>
          </div>
        </section>

        <section className={section} aria-labelledby="questions">
          <h2 id="questions" className={h2}>Questions fréquentes</h2>
          <dl className="grid gap-6 md:grid-cols-2">
            {questions.map((item) => (
              <div key={item.q}>
                <dt className="font-semibold">{item.q}</dt>
                <dd className="text-dim">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${ui.card} grid justify-items-start gap-4`} aria-labelledby="commencer">
          <h2 id="commencer" className={h2}>Enregistrez votre dernière facture</h2>
          <p className="text-dim">Celle dont vous vous demandez si elle a été payée.</p>
          <Link href="/inscription" className={ui.primary}>Créer mon compte</Link>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl border-t border-line p-6 text-sm text-dim">
        <p data-testid="avertissement">
          Suivi Factures est un outil de suivi personnel. Il ne remplace ni votre comptabilité ni un conseil juridique.
        </p>
      </footer>
    </>
  );
}

async function SessionActions() {
  return <Actions signedIn={Boolean(await getSession())} />;
}

function Actions({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return <Link href="/app" className={`${ui.primary} justify-self-start`}>Ouvrir mes factures</Link>;
  }
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-3">
        <Link href="/inscription" className={ui.primary}>Commencer gratuitement</Link>
        <Link href="/connexion" className={ui.secondary}>Se connecter</Link>
      </div>
      <p className="text-sm text-dim">Gratuit jusqu&apos;à {FREE_INVOICE_LIMIT} factures. Sans carte bancaire.</p>
    </div>
  );
}
