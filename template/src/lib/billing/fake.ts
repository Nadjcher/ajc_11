import Stripe from "stripe";
import type { Billing } from "./index";
import { verifyStripeSignature } from "./stripe";

/** Secret du paiement simulé. Sans valeur hors de la machine du développeur. */
const SECRET = "whsec_simulation_locale";

/**
 * Paiement simulé pour le développement et les tests. Il ne court-circuite rien : la page de simulation
 * envoie à l'app une vraie notification signée, traitée par le même code que celles de Stripe.
 */
export function fakeBilling(appUrl: string): Billing {
  return {
    simulated: true,
    createCheckout: async () => `${appUrl}/dev/paiement?mode=paiement`,
    createPortal: async () => `${appUrl}/dev/paiement?mode=portail`,
    // Rien à résilier ailleurs : l'abonnement simulé n'existe que dans la base de l'app.
    cancelSubscription: async () => {},
    verifyWebhook: (rawBody, signature) => verifyStripeSignature(rawBody, signature, SECRET),
  };
}

let sequence = 0;

/** Envoie à l'app la notification que Stripe aurait envoyée pour cet abonnement. */
export async function sendFakeSubscriptionEvent(
  appUrl: string,
  type: "customer.subscription.created" | "customer.subscription.deleted",
  userId: string,
  subscriptionId = `sub_simule_${userId}`,
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({
    id: `evt_simule_${Date.now()}_${++sequence}`,
    type,
    created: now,
    data: {
      object: {
        id: subscriptionId,
        customer: `cus_simule_${userId}`,
        status: type === "customer.subscription.deleted" ? "canceled" : "active",
        cancel_at_period_end: false,
        metadata: { userId },
        items: { data: [{ current_period_end: now + 30 * 24 * 3600, price: { id: "price_simule" } }] },
      },
    },
  });
  const signature = new Stripe("sk_verification_seule").webhooks.generateTestHeaderString({ payload, secret: SECRET });
  const response = await fetch(`${appUrl}/api/billing/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "stripe-signature": signature },
    body: payload,
  });
  if (!response.ok) throw new Error(`Notification simulée refusée (HTTP ${response.status})`);
}
