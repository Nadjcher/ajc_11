// Abonnements. Lecture toujours filtrée par utilisateur ; écriture uniquement à partir
// d'événements authentifiés du fournisseur de paiement, jamais à partir d'une saisie.
import { and, desc, eq, notInArray } from "drizzle-orm";
import type { Db } from "@/db";
import { user } from "@/db/auth-schema";
import type { SubscriptionChange } from "./events";
import { billingEvents, subscriptions } from "./table";

/** L'accès Pro est maintenu pendant un retard de paiement : le fournisseur relance, puis annule. */
const PRO_STATUSES = ["active", "trialing", "past_due"];
/** États définitifs : un abonnement terminé ne revient jamais. */
export const FINAL_STATUSES = ["canceled", "incomplete_expired"];
/** À date égale (les dates du fournisseur sont à la seconde), l'état le plus avancé l'emporte. */
const rank = (status: string) => (FINAL_STATUSES.includes(status) ? 2 : status === "incomplete" ? 0 : 1);


export type Subscription = {
  subscriptionId: string;
  status: string;
  customerId: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

/** L'abonnement qui fait foi pour cet utilisateur : celui qui donne le plan Pro s'il y en a un, sinon le plus récent. */
export async function getSubscription(db: Db, userId: string): Promise<Subscription | null> {
  const rows = await db
    .select({
      subscriptionId: subscriptions.subscriptionId,
      status: subscriptions.status,
      customerId: subscriptions.customerId,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
    })
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.lastEventAt), desc(subscriptions.updatedAt));
  return rows.find((row) => PRO_STATUSES.includes(row.status)) ?? rows[0] ?? null;
}

/** Identifiants des abonnements non terminés de l'utilisateur : ceux qu'il faut résilier avant de supprimer son compte. */
export async function listOpenSubscriptionIds(db: Db, userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: subscriptions.subscriptionId })
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), notInArray(subscriptions.status, FINAL_STATUSES)));
  return rows.map((row) => row.id);
}

export function isPro(subscription: Subscription | null): boolean {
  return subscription !== null && PRO_STATUSES.includes(subscription.status);
}

export type Applied = "appliqué" | "déjà traité" | "périmé" | "utilisateur inconnu";

/**
 * Applique un changement d'abonnement. Sûr face à ce que fait réellement un fournisseur :
 * livraisons en double, simultanées ou dans le désordre, événements de la même seconde,
 * plusieurs abonnements pour un même utilisateur.
 */
export function applySubscriptionChange(db: Db, change: SubscriptionChange): Promise<Applied> {
  return db.transaction(async (tx) => {
    // Verrou sur l'utilisateur : deux notifications simultanées sont traitées l'une après l'autre,
    // même quand l'abonnement n'a pas encore de ligne à verrouiller.
    const [owner] = await tx.select({ id: user.id }).from(user).where(eq(user.id, change.userId)).for("update");
    // Avant d'enregistrer l'événement : s'il faut le rejouer (résiliation de l'orphelin en échec), il ne doit pas passer pour « déjà traité ».
    if (!owner) return "utilisateur inconnu";

    const fresh = await tx.insert(billingEvents).values({ id: change.eventId }).onConflictDoNothing().returning();
    if (fresh.length === 0) return "déjà traité";

    const [current] = await tx.select().from(subscriptions).where(eq(subscriptions.subscriptionId, change.subscriptionId));
    if (current) {
      // Un abonnement ne change pas de titulaire.
      if (current.userId !== change.userId) return "périmé";
      if (FINAL_STATUSES.includes(current.status)) return "périmé";
      const delta = change.occurredAt.getTime() - current.lastEventAt.getTime();
      if (delta < 0 || (delta === 0 && rank(change.status) < rank(current.status))) return "périmé";
    }

    const values = {
      userId: change.userId,
      customerId: change.customerId,
      status: change.status,
      priceId: change.priceId,
      currentPeriodEnd: change.currentPeriodEnd,
      cancelAtPeriodEnd: change.cancelAtPeriodEnd,
      lastEventAt: change.occurredAt,
      updatedAt: new Date(),
    };
    await tx
      .insert(subscriptions)
      .values({ subscriptionId: change.subscriptionId, ...values })
      .onConflictDoUpdate({ target: subscriptions.subscriptionId, set: values });
    return "appliqué";
  });
}
