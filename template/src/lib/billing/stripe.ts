import Stripe from "stripe";
import type { Billing } from "./index";

type Config = { secretKey: string; webhookSecret: string; priceId: string; appUrl: string };

/** La partie du client Stripe utilisée ici : remplaçable par un double dans les tests. */
export type StripeClient = {
  checkout: { sessions: { create(params: Stripe.Checkout.SessionCreateParams): Promise<{ url: string | null }> } };
  billingPortal: { sessions: { create(params: Stripe.BillingPortal.SessionCreateParams): Promise<{ url: string }> } };
  subscriptions: { cancel(id: string): Promise<unknown>; retrieve(id: string): Promise<{ status: string }> };
};

/** Vérification de signature seule : ne fait aucun appel réseau, la clé d'API n'est pas utilisée. */
export function verifyStripeSignature(rawBody: string, signature: string | null, webhookSecret: string): unknown {
  if (!signature) throw new Error("Signature absente");
  return new Stripe("sk_verification_seule").webhooks.constructEvent(rawBody, signature, webhookSecret);
}

export function stripeBilling(config: Config, client: StripeClient = new Stripe(config.secretKey)): Billing {
  const back = `${config.appUrl}/app/abonnement`;
  return {
    simulated: false,
    async createCheckout({ userId, email, customerId }) {
      const session = await client.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: config.priceId, quantity: 1 }],
        success_url: `${back}?paiement=ok`,
        cancel_url: back,
        client_reference_id: userId,
        // Un client Stripe existant est réutilisé : pas de doublon à chaque réabonnement.
        ...(customerId ? { customer: customerId } : { customer_email: email }),
        // C'est ce qui permet de rattacher chaque événement d'abonnement à son utilisateur.
        subscription_data: { metadata: { userId } },
      });
      if (!session.url) throw new Error("Stripe n'a pas renvoyé d'adresse de paiement");
      return session.url;
    },
    async createPortal(customerId) {
      const session = await client.billingPortal.sessions.create({ customer: customerId, return_url: back });
      return session.url;
    },
    async cancelSubscription(subscriptionId) {
      try {
        await client.subscriptions.cancel(subscriptionId);
      } catch (error) {
        // Déjà supprimé ou déjà résilié chez Stripe : le but est atteint. Toute autre erreur remonte, et bloque la suppression du compte.
        if ((error as { code?: string } | null)?.code === "resource_missing") return;
        const current = await client.subscriptions.retrieve(subscriptionId).catch(() => null);
        if (current?.status !== "canceled") throw error;
      }
    },
    verifyWebhook: (rawBody, signature) => verifyStripeSignature(rawBody, signature, config.webhookSecret),
  };
}
