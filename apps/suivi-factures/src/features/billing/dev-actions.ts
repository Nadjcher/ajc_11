"use server";

import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/auth/session";
import { getDb } from "@/db";
import { env } from "@/env";
import { getBilling } from "@/lib/billing";
import { sendFakeSubscriptionEvent } from "@/lib/billing/fake";
import { getSubscription } from "./repo";

/** Paiement simulé : introuvable dès qu'un vrai fournisseur est configuré ou hors de localhost. */
async function simulatedUser() {
  if (!getBilling()?.simulated) notFound();
  return requireUser();
}

export async function simulatePaymentAction() {
  const user = await simulatedUser();
  // Comme chez le vrai fournisseur, chaque paiement crée un nouvel abonnement.
  await sendFakeSubscriptionEvent(env().APP_URL, "customer.subscription.created", user.id, `sub_simule_${user.id}_${Date.now()}`);
  redirect("/app/abonnement?paiement=ok");
}

export async function simulateCancelAction() {
  const user = await simulatedUser();
  const current = await getSubscription(await getDb(), user.id);
  if (current) await sendFakeSubscriptionEvent(env().APP_URL, "customer.subscription.deleted", user.id, current.subscriptionId);
  redirect("/app/abonnement");
}
