import { getDb } from "@/db";
import { parseSubscriptionEvent } from "@/features/billing/events";
import { applySubscriptionChange, FINAL_STATUSES } from "@/features/billing/repo";
import { env } from "@/env";
import { getBilling } from "@/lib/billing";
import { logger } from "@/lib/logger";

/**
 * Notifications du fournisseur de paiement. C'est la seule porte par laquelle un abonnement change :
 * rien de ce que fait le navigateur de l'utilisateur ne peut lui donner le plan Pro.
 */
export async function POST(request: Request) {
  const billing = getBilling();
  if (!billing) return new Response(null, { status: 404 });

  // Le corps brut, tel que reçu : la signature porte sur ces octets exacts.
  const rawBody = await request.text();
  let event: unknown;
  try {
    event = billing.verifyWebhook(rawBody, request.headers.get("stripe-signature"));
  } catch {
    return Response.json({ error: "signature invalide" }, { status: 400 });
  }

  try {
    const change = parseSubscriptionEvent(event);
    if ("ignored" in change) return Response.json({ received: true, result: change.ignored });
    // Un compte Stripe peut porter d'autres produits : seul le tarif de cette app donne le plan Pro.
    const expectedPrice = env().STRIPE_PRICE_ID;
    if (expectedPrice && change.priceId !== expectedPrice) return Response.json({ received: true, result: "autre tarif" });
    const result = await applySubscriptionChange(await getDb(), change);
    // Paiement abouti pour un compte supprimé entre-temps : personne ne pourrait plus résilier cet abonnement.
    // On le résilie ici ; en cas d'échec, l'erreur fait rejouer la notification par le fournisseur.
    if (result === "utilisateur inconnu" && !FINAL_STATUSES.includes(change.status)) {
      await billing.cancelSubscription(change.subscriptionId);
      logger.warn("billing.orphelin-résilié", { eventId: change.eventId });
    }
    logger.info("billing.événement", { eventId: change.eventId, status: change.status, result });
    return Response.json({ received: true, result });
  } catch (error) {
    // 500 : le fournisseur réessaiera, et l'événement sera rejoué sans risque.
    logger.error("billing.événement", { error });
    return Response.json({ error: "traitement impossible" }, { status: 500 });
  }
}
