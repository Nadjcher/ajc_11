import { boolean, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "@/db/auth-schema";

/**
 * Chaque abonnement, tel que le fournisseur de paiement l'a annoncé en dernier. Une ligne par abonnement
 * et non par utilisateur : un essai de paiement abandonné ne doit jamais masquer un abonnement payé.
 */
export const subscriptions = pgTable("subscriptions", {
  subscriptionId: text("subscription_id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  customerId: text("customer_id").notNull(),
  status: text("status").notNull(),
  priceId: text("price_id"),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  /** Date de l'événement qui a produit cet état : un événement plus ancien ne doit pas l'écraser. */
  lastEventAt: timestamp("last_event_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("subscriptions_user_idx").on(t.userId)]);

/** Événements déjà traités : le fournisseur peut livrer deux fois le même. */
export const billingEvents = pgTable("billing_events", {
  id: text("id").primaryKey(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});
