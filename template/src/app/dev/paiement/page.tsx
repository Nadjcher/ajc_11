import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/auth/session";
import { ui } from "@/components/ui";
import { simulateCancelAction, simulatePaymentAction } from "@/features/billing/dev-actions";
import { getBilling } from "@/lib/billing";

export const metadata: Metadata = { title: "Paiement simulé", robots: { index: false } };

type Props = { searchParams: Promise<{ mode?: string }> };

/** Remplace la page de Stripe en développement et en test. N'existe pas quand un vrai paiement est configuré. */
export default function Page({ searchParams }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
      <Suspense fallback={<p className="text-stone-700">Chargement…</p>}>
        <Simulation searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Simulation({ searchParams }: Props) {
  const { mode } = await searchParams;
  if (!getBilling()?.simulated) notFound();
  const user = await requireUser();
  const portal = mode === "portail";
  return (
    <>
      <p className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Paiement simulé : aucune carte, aucun argent. Cette page remplace celle de Stripe hors production.
      </p>
      <h1 className="text-2xl font-bold">{portal ? "Gérer l'abonnement" : "Plan Pro"}</h1>
      <p className="break-words text-stone-700">Compte : {user.email}</p>
      <form action={portal ? simulateCancelAction : simulatePaymentAction}>
        <button type="submit" className={ui.primary}>{portal ? "Résilier (simulation)" : "Payer (simulation)"}</button>
      </form>
    </>
  );
}
