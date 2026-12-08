import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/auth/session";
import { Scene } from "@/components/Scene";
import { ui } from "@/components/ui";
import { FREE_TRADE_LIMIT } from "@/features/billing/plan";

export const metadata: Metadata = {
  title: { absolute: "Journal Crypto — le journal de trading des débutants en crypto" },
  description: `Notez chaque trade en trente secondes et voyez ce qui vous fait gagner et ce qui vous fait perdre. Gratuit jusqu'à ${FREE_TRADE_LIMIT} trades.`,
};

// Chaque bénéfice correspond à une fonction livrée : rien n'est promis que l'app ne fasse pas.
const benefits = [
  {
    title: "Votre résultat, sans tableur",
    text: "Vous saisissez la paire, le sens, les prix et la quantité. Le gain ou la perte est calculé pour vous, frais déduits quand vous les saisissez. Les positions vendeuses sont prises en charge.",
  },
  {
    title: "Vos trades, erreur par erreur",
    text: "Pas de plan, sortie trop tardive, position trop grosse, émotion : vous notez l'erreur commise, le bilan additionne le résultat des trades où vous l'avez notée.",
  },
  {
    title: "Un bilan honnête",
    text: "Résultat total, taux de réussite, gain moyen, perte moyenne et rapport entre les deux. Calculés sur vos trades à vous.",
  },
];

const steps = [
  "Vous clôturez un trade sur votre plateforme habituelle.",
  "Vous le notez ici en trente secondes, avec l'erreur commise s'il y en a une.",
  "Vous ouvrez votre bilan.",
];

const limits = [
  "Il ne se connecte pas à votre plateforme d'échange : chaque trade se saisit à la main.",
  "Il ne donne aucun conseil et aucun signal d'achat ou de vente.",
  "Il note les trades clôturés, pas les positions encore ouvertes.",
  "Il suppose que tous vos trades sont dans la même monnaie, sans conversion.",
  "Il ne compte pas les coûts de financement ni la liquidation des positions à effet de levier, et ne fait pas votre déclaration fiscale.",
];

const questions = [
  {
    q: "Je tiens déjà un tableur.",
    a: "S'il est à jour et que vous le relisez, gardez-le. Journal Crypto s'adresse à ceux qui l'ont abandonné : la saisie prend trente secondes et le bilan se calcule seul.",
  },
  {
    q: "Vous avez accès à mon compte d'échange ?",
    a: "Non. Aucune clé, aucune connexion à une plateforme. L'app ne connaît que ce que vous y écrivez.",
  },
  {
    q: "Mes trades sont-ils privés ?",
    a: "Oui. Ils ne sont visibles que de vous : il n'y a ni profil public ni classement.",
  },
  {
    q: "Est-ce que ça va me faire gagner ?",
    a: "Pas tout seul. Un journal ne prédit rien : il vous montre vos erreurs répétées. Ce que vous en faites vous appartient.",
  },
  {
    q: "Puis-je m'en servir pour mes impôts ?",
    a: "Non. Journal Crypto ne calcule pas de plus-value imposable et ne remplace ni un outil de déclaration ni un professionnel.",
  },
  {
    q: "Et si j'arrête de payer ?",
    a: `Vos trades restent visibles. Vous ne pouvez plus en ajouter tant que vous en avez ${FREE_TRADE_LIMIT} ou plus.`,
  },
];

const section = "grid gap-5";
const h2 = "text-3xl";

// La scène ne nomme que ce que l'app fait : un trade noté, l'erreur associée, le bilan. Les petits nœuds sont du décor.
const NODES = [
  { id: "trade", label: "Trade", x: 95, y: 205, size: 8 },
  { id: "erreur", label: "Erreur notée", x: 205, y: 120, size: 8 },
  { id: "bilan", label: "Bilan", x: 315, y: 190, size: 11 },
  { id: "a", x: 60, y: 110 }, { id: "b", x: 140, y: 55 }, { id: "c", x: 265, y: 50 }, { id: "d", x: 345, y: 95 },
  { id: "e", x: 160, y: 250 }, { id: "f", x: 255, y: 255 }, { id: "g", x: 35, y: 245 }, { id: "h", x: 370, y: 255 },
];
const LINKS: [string, string][] = [
  ["trade", "erreur"], ["erreur", "bilan"],
  ["a", "trade"], ["a", "b"], ["b", "erreur"], ["c", "erreur"], ["c", "d"], ["d", "bilan"],
  ["e", "trade"], ["e", "bilan"], ["f", "bilan"], ["g", "trade"], ["h", "bilan"], ["e", "f"],
];

export default function Home() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-20 p-6 py-12">
        <header className="grid gap-10 md:grid-cols-2 md:items-center">
          <div className="grid gap-6">
          <p className={ui.eyebrow}>Journal Crypto</p>
          <h1 className="text-4xl sm:text-5xl">Savez-vous vraiment si vous gagnez en crypto ?</h1>
          <p className="text-lg text-dim">
            Notez chaque trade en trente secondes. Journal Crypto calcule votre résultat et vous montre, chiffres à
            l&apos;appui, ce qui vous fait gagner et ce qui vous fait perdre.
          </p>
          {/* La session se lit à la requête : elle arrive derrière la frontière, le reste est statique. */}
          <Suspense fallback={<Actions signedIn={false} />}>
            <SessionActions />
          </Suspense>
          </div>
          <div className={`${ui.card} min-w-0`}>
            <Scene nodes={NODES} links={LINKS} caption="Un trade noté, l'erreur associée, puis le bilan." />
          </div>
        </header>

        <section className={section} aria-labelledby="benefices">
          <h2 id="benefices" className={h2}>Ce que vous y gagnez</h2>
          <ul className="grid gap-5 md:grid-cols-3">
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
          <h2 id="limites" className={h2}>Ce que Journal Crypto ne fait pas</h2>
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
              <p className="text-dim">Jusqu&apos;à {FREE_TRADE_LIMIT} trades, toutes les fonctions. Sans carte bancaire.</p>
            </div>
            <div data-testid="offre-pro" className={`${ui.card} grid gap-2 border-neon/50`}>
              <h3 className="font-semibold">Pro</h3>
              <p className="font-display text-4xl">5 € <span className="text-base font-normal text-dim">par mois</span></p>
              <p className="text-dim">Trades illimités. Résiliable à tout moment ; vos trades restent visibles.</p>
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
          <h2 id="commencer" className={h2}>Notez votre dernier trade</h2>
          <p className="text-dim">Le premier est le plus difficile. Il prend trente secondes.</p>
          <Link href="/inscription" className={ui.primary}>Créer mon journal</Link>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl border-t border-line p-6 text-sm text-dim">
        <p data-testid="avertissement">
          Journal Crypto est un outil de suivi personnel. Il ne fournit aucun conseil en investissement. Le trading de
          cryptomonnaies comporte un risque de perte en capital.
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
    return <Link href="/app" className={`${ui.primary} justify-self-start`}>Ouvrir mon journal</Link>;
  }
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-3">
        <Link href="/inscription" className={ui.primary}>Commencer gratuitement</Link>
        <Link href="/connexion" className={ui.secondary}>Se connecter</Link>
      </div>
      <p className="text-sm text-dim">Gratuit jusqu&apos;à {FREE_TRADE_LIMIT} trades. Sans carte bancaire.</p>
    </div>
  );
}
