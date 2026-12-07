import { z } from "zod";

/** Ce que l'app retient d'un événement d'abonnement, quel que soit le fournisseur. */
export type SubscriptionChange = {
  eventId: string;
  occurredAt: Date;
  userId: string;
  customerId: string;
  subscriptionId: string;
  status: string;
  priceId: string | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

const TYPES = ["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"];

const subscriptionEvent = z.object({
  id: z.string().min(1),
  type: z.string(),
  created: z.number().int(),
  data: z.object({
    object: z.object({
      id: z.string().min(1),
      customer: z.union([z.string().min(1), z.object({ id: z.string().min(1) })]),
      status: z.string().min(1),
      cancel_at_period_end: z.boolean().default(false),
      // Selon la version de l'API Stripe, la fin de période est sur l'abonnement ou sur sa ligne.
      current_period_end: z.number().int().nullish(),
      metadata: z.record(z.string(), z.string()).default({}),
      items: z
        .object({
          data: z.array(
            z.object({
              current_period_end: z.number().int().nullish(),
              price: z.object({ id: z.string() }).nullish(),
            }),
          ),
        })
        .default({ data: [] }),
    }),
  }),
});

export type Ignored = { ignored: string };

/**
 * Traduit un événement Stripe déjà authentifié. Renvoie `{ ignored }` pour ce qui ne concerne pas
 * les abonnements ; lève une erreur si un événement d'abonnement est illisible.
 */
export function parseSubscriptionEvent(event: unknown): SubscriptionChange | Ignored {
  const type = (event as { type?: unknown } | null)?.type;
  if (typeof type !== "string" || !TYPES.includes(type)) return { ignored: "type non suivi" };

  const { id, created, data } = subscriptionEvent.parse(event);
  const sub = data.object;
  const userId = sub.metadata.userId;
  // Abonnement créé hors de l'app (tableau de bord Stripe, autre produit) : rien à rattacher.
  if (!userId) return { ignored: "abonnement sans utilisateur" };

  const item = sub.items.data[0];
  const periodEnd = sub.current_period_end ?? item?.current_period_end ?? null;
  return {
    eventId: id,
    occurredAt: new Date(created * 1000),
    userId,
    customerId: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    subscriptionId: sub.id,
    status: type === "customer.subscription.deleted" ? "canceled" : sub.status,
    priceId: item?.price?.id ?? null,
    currentPeriodEnd: periodEnd === null ? null : new Date(periodEnd * 1000),
    cancelAtPeriodEnd: sub.cancel_at_period_end,
  };
}
