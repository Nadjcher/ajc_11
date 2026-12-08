"use server";

import { requireUser } from "@/auth/session";
import { getDb } from "@/db";
import { getBilling } from "@/lib/billing";
import { logger } from "@/lib/logger";
import { getSubscription, isPro } from "./repo";

export type Redirection = { url: string } | { error: string };

const UNAVAILABLE = "Le paiement est momentanément indisponible. Réessayez dans quelques minutes.";

/** Adresse de la page de paiement. Ne change aucun droit : seul le fournisseur, par notification, le peut. */
export async function startCheckoutAction(): Promise<Redirection> {
  const user = await requireUser();
  const billing = getBilling();
  if (!billing) return { error: "Le paiement n'est pas encore activé." };

  const subscription = await getSubscription(await getDb(), user.id);
  if (isPro(subscription)) return { error: "Vous êtes déjà au plan Pro." };
  try {
    return { url: await billing.createCheckout({ userId: user.id, email: user.email, customerId: subscription?.customerId }) };
  } catch (error) {
    logger.error("billing.paiement", { error });
    return { error: UNAVAILABLE };
  }
}

/** Adresse de l'espace de gestion de l'abonnement, pour le client de l'utilisateur connecté uniquement. */
export async function openPortalAction(): Promise<Redirection> {
  const user = await requireUser();
  const billing = getBilling();
  if (!billing) return { error: "Le paiement n'est pas encore activé." };

  const subscription = await getSubscription(await getDb(), user.id);
  if (!subscription) return { error: "Vous n'avez pas d'abonnement à gérer." };
  try {
    return { url: await billing.createPortal(subscription.customerId) };
  } catch (error) {
    logger.error("billing.portail", { error });
    return { error: UNAVAILABLE };
  }
}
