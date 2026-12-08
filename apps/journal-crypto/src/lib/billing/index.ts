import { devToolsEnabled, env } from "@/env";
import { fakeBilling } from "./fake";
import { stripeBilling } from "./stripe";

export type CheckoutRequest = { userId: string; email: string; customerId?: string };

/** Tout ce que l'app demande à un fournisseur de paiement. Le reste du code ignore lequel. */
export interface Billing {
  /** Adresse de la page de paiement de l'abonnement Pro. */
  createCheckout(request: CheckoutRequest): Promise<string>;
  /** Adresse de l'espace où le client gère ou résilie son abonnement. */
  createPortal(customerId: string): Promise<string>;
  /** Résilie immédiatement un abonnement (suppression du compte). Sans effet s'il n'existe plus. */
  cancelSubscription(subscriptionId: string): Promise<void>;
  /** Authentifie une notification du fournisseur et renvoie son contenu. Lève une erreur si la signature est fausse. */
  verifyWebhook(rawBody: string, signature: string | null): unknown;
  /** Vrai pour le paiement simulé : jamais en production. */
  readonly simulated: boolean;
}

/** Stripe si configuré ; paiement simulé en développement et en test ; `null` sinon (paiement désactivé). */
export function getBilling(): Billing | null {
  const e = env();
  if (e.STRIPE_SECRET_KEY && e.STRIPE_WEBHOOK_SECRET && e.STRIPE_PRICE_ID) {
    return stripeBilling({
      secretKey: e.STRIPE_SECRET_KEY,
      webhookSecret: e.STRIPE_WEBHOOK_SECRET,
      priceId: e.STRIPE_PRICE_ID,
      appUrl: e.APP_URL,
    });
  }
  return devToolsEnabled(e) ? fakeBilling(e.APP_URL) : null;
}
