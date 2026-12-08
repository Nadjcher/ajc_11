// Registre des données personnelles. Toute table rattachée à un utilisateur doit y figurer :
// soit avec la fonction qui extrait ses données pour l'export, soit exclue avec la raison.
// « Rattachée » = reliée à `user` par une clé étrangère, directement ou par une table parente,
// quel que soit le nom de la colonne. Un test (account.test.ts) échoue si une telle table manque ici
// ou si l'une de ses clés étrangères n'est pas en cascade (elle survivrait au compte ou bloquerait sa suppression).
// Ce que le test ne peut pas voir : une donnée reliée à une personne sans clé étrangère (par son e-mail, par exemple). À éviter.
//
// Ajouter une fonction à l'app = ajouter sa table ici.
import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { session } from "@/db/auth-schema";
import { subscriptions } from "@/features/billing/table";
import { listInvoices } from "@/features/invoices/repo";

type Exporter = (db: Db, userId: string) => Promise<unknown>;
export type UserTable = Exporter | { excluded: string };

/** Clé : nom SQL de la table. */
export const USER_DATA: Record<string, UserTable> = {
  // Les factures saisies, avec le nom de leurs clients : des données de tiers, que l'utilisateur retrouve dans son export.
  invoices: (db, userId) => listInvoices(db, userId),
  subscriptions: (db, userId) =>
    db
      .select({
        // Identifiants chez le prestataire de paiement : ils permettent d'y exercer ses droits.
        subscriptionId: subscriptions.subscriptionId,
        customerId: subscriptions.customerId,
        priceId: subscriptions.priceId,
        status: subscriptions.status,
        currentPeriodEnd: subscriptions.currentPeriodEnd,
        cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
        updatedAt: subscriptions.updatedAt,
      })
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .orderBy(desc(subscriptions.lastEventAt)),
  // Les connexions, sans le jeton de session.
  session: (db, userId) =>
    db
      .select({ createdAt: session.createdAt, expiresAt: session.expiresAt, ipAddress: session.ipAddress, userAgent: session.userAgent })
      .from(session)
      .where(eq(session.userId, userId))
      .orderBy(desc(session.createdAt)),
  account: { excluded: "ne contient que le mot de passe haché, qui ne s'exporte pas" },
};
