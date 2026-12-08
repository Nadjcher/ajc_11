import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/auth/session";
import { ui } from "@/components/ui";
import { FREE_TRADE_LIMIT } from "@/features/billing/plan";

export const metadata: Metadata = {
  title: { absolute: "Journal Crypto — le journal de trading des débutants en crypto" },
  description: `Notez chaque trade en trente secondes et voyez ce qui vous fait gagner et ce qui vous fait perdre. Gratuit jusqu'à ${FREE_TRADE_LIMIT} trades.`,
};

// Chaque bénéfice correspond à une fonction livrée : rien n'est promis que l'app ne fasse pas.
const benefits = [
  {
    title: "Votre vrai résultat, sans tableur",
    text: "Vous saisissez la paire, le sens, les prix et la quantité. Le gain ou la perte est calculé pour vous, à l'achat comme à la vente à découvert.",
  },
  {
    title: "Ce que chaque erreur vous coûte",
    text: "Pas de plan, sortie trop tardive, position trop grosse, émotion : vous notez l'erreur commise, le bilan additionne ce que chacune vous a coûté.",
  },
  {
    title: "Un bilan honnête",
    text: "Résultat total, taux de réussite, gain moyen, perte moyenne. Quatre chiffres, calculés sur vos trades à vous.",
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
  "Il ne compte ni les frais ni l'effet de levier, et ne fait pas votre déclaration fiscale.",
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
    q: "Et si j'arrête de payer ?",
    a: `Vos trades restent visibles. Vous ne pouvez plus en ajouter tant que vous en avez ${FREE_TRADE_LIMIT} ou plus.`,
  },
];

const section = "grid gap-4";
const h2 = "text-xl font-bold";

export default function Home() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 p-6 py-10">
        <header className="grid gap-5">
          <p className="font-semibold">Journal Crypto</p>
          <h1 className="text-3xl font-bold sm:text-4xl">Savez-vous vraiment si vous gagnez en crypto ?</h1>
          <p className="text-lg text-stone-700">
            Notez chaque trade en trente secondes. Journal Crypto calcule votre résultat et vous montre, chiffres à
            l&apos;appui, ce qui vous fait gagner et ce qui vous fait perdre.
          </p>
          {/* La session se lit à la requête : elle arrive derrière la frontière, le reste est statique. */}
          <Suspense fallback={<Actions signedIn={false} />}>
            <SessionActions />
          </Suspense>
        </header>

        <section className={section} aria-labelledby="benefices">
          <h2 id="benefices" className={h2}>Ce que vous y gagnez</h2>
          <ul className="grid gap-3">
            {benefits.map((benefit) => (
              <li key={benefit.title} className="rounded border border-stone-200 bg-white p-4">
                <h3 className="font-semibold">{benefit.title}</h3>
                <p className="text-stone-700">{benefit.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={section} aria-labelledby="etapes">
          <h2 id="etapes" className={h2}>Comment ça marche</h2>
          <ol className="grid list-decimal gap-2 pl-5 text-stone-700">
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>

        <section className={section} aria-labelledby="limites">
          <h2 id="limites" className={h2}>Ce que Journal Crypto ne fait pas</h2>
          <p className="text-stone-700">Autant le savoir avant de commencer.</p>
          <ul data-testid="limites" className="grid list-disc gap-2 pl-5 text-stone-700">
            {limits.map((limit) => <li key={limit}>{limit}</li>)}
          </ul>
        </section>

        <section className={section} aria-labelledby="prix">
          <h2 id="prix" className={h2}>Prix</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div data-testid="offre-gratuite" className="rounded border border-stone-200 bg-white p-4">
              <h3 className="font-semibold">Gratuit</h3>
              <p className="text-2xl font-bold">0 €</p>
              <p className="text-stone-700">Jusqu&apos;à {FREE_TRADE_LIMIT} trades, toutes les fonctions. Sans carte bancaire.</p>
            </div>
            <div data-testid="offre-pro" className="rounded border border-stone-900 bg-white p-4">
              <h3 className="font-semibold">Pro</h3>
              <p className="text-2xl font-bold">5 € <span className="text-base font-normal text-stone-700">par mois</span></p>
              <p className="text-stone-700">Trades illimités. Résiliable à tout moment ; vos trades restent visibles.</p>
            </div>
          </div>
        </section>

        <section className={section} aria-labelledby="questions">
          <h2 id="questions" className={h2}>Questions fréquentes</h2>
          <dl className="grid gap-4">
            {questions.map((item) => (
              <div key={item.q}>
                <dt className="font-semibold">{item.q}</dt>
                <dd className="text-stone-700">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="grid justify-items-start gap-4 rounded border border-stone-200 bg-white p-5" aria-labelledby="commencer">
          <h2 id="commencer" className={h2}>Notez votre dernier trade</h2>
          <p className="text-stone-700">Le premier est le plus difficile. Il prend trente secondes.</p>
          <Link href="/inscription" className={ui.primary}>Créer mon journal</Link>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-2xl border-t border-stone-200 p-6 text-sm text-stone-700">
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
      <p className="text-sm text-stone-700">Gratuit jusqu&apos;à {FREE_TRADE_LIMIT} trades. Sans carte bancaire.</p>
    </div>
  );
}
