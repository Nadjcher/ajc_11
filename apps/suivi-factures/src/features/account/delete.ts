import type { Db } from "@/db";
import { listOpenSubscriptionIds } from "@/features/billing/repo";
import type { Billing } from "@/lib/billing";

/**
 * Résilie chez le fournisseur de paiement tous les abonnements en cours de l'utilisateur.
 * À faire avant de supprimer son compte : sinon il continuerait d'être prélevé pour un compte qui n'existe plus.
 * Lève une erreur si une résiliation échoue ; le compte n'est alors pas supprimé.
 */
export async function cancelSubscriptionsOf(db: Db, userId: string, billing: Pick<Billing, "cancelSubscription"> | null): Promise<void> {
  const open = await listOpenSubscriptionIds(db, userId);
  if (open.length === 0) return;
  if (!billing) throw new Error("Abonnement en cours mais paiement non configuré : résiliation impossible");
  for (const subscriptionId of open) await billing.cancelSubscription(subscriptionId);
}
