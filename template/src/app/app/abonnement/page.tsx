import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/auth/session";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { openPortalAction, startCheckoutAction } from "@/features/billing/actions";
import { BillingButton } from "@/features/billing/BillingButton";
import { FREE_PROJECT_LIMIT } from "@/features/billing/plan";
import { getSubscription, isPro } from "@/features/billing/repo";
import { getBilling } from "@/lib/billing";

export const metadata: Metadata = { title: "Abonnement — Mon SaaS" };

export default function Page({ searchParams }: PageProps<"/app/abonnement">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Abonnement</h1>
        <Link href="/app" className={ui.link}>Retour à mon espace</Link>
      </header>
      <Suspense fallback={<p className="text-stone-700">Chargement…</p>}>
        <Plan searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

async function Plan({ searchParams }: Pick<PageProps<"/app/abonnement">, "searchParams">) {
  const user = await requireUser();
  const justPaid = (await searchParams).paiement === "ok";
  if (!getBilling()) return <p className="text-stone-700">Le paiement n&apos;est pas encore activé.</p>;

  const subscription = await getSubscription(await getDb(), user.id);
  const pro = isPro(subscription);
  return (
    <section className="flex flex-col gap-4 rounded border border-stone-200 bg-white p-4">
      <p>
        Plan actuel : <strong data-testid="plan">{pro ? "Pro" : "Gratuit"}</strong>
      </p>
      {pro ? (
        <>
          <p className="text-stone-700">Projets illimités.</p>
          {subscription?.status === "past_due" && (
            <p role="alert" className={ui.error}>Le dernier paiement a échoué. Mettez à jour votre moyen de paiement.</p>
          )}
          {subscription?.currentPeriodEnd && (
            <p className="text-stone-700">
              {subscription.cancelAtPeriodEnd ? "Se termine le " : "Prochain renouvellement le "}
              {date.format(subscription.currentPeriodEnd)}.
            </p>
          )}
          <BillingButton action={openPortalAction} label="Gérer mon abonnement" />
        </>
      ) : justPaid ? (
        // Le fournisseur confirme le paiement par notification, parfois quelques secondes après le retour.
        // Pas de bouton ici : il ne faut pas inviter à payer une seconde fois.
        <p role="status" className="text-stone-700">
          Paiement reçu, confirmation en cours. <Link href="/app/abonnement?paiement=ok" className={ui.link}>Actualiser</Link>
        </p>
      ) : (
        <>
          <p className="text-stone-700">Jusqu&apos;à {FREE_PROJECT_LIMIT} projets. Le plan Pro lève cette limite.</p>
          <BillingButton action={startCheckoutAction} label="Passer au plan Pro" primary />
        </>
      )}
    </section>
  );
}
