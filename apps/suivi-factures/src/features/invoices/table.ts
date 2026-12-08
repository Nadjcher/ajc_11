import { sql } from "drizzle-orm";
import { bigint, check, date, index, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/db/auth-schema";

/** Une facture émise. Le statut n'est pas stocké : il se déduit des dates. */
export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    client: text("client").notNull(),
    number: text("number").notNull(),
    // Décimal exact : pas de nombres flottants pour de l'argent.
    amount: numeric("amount", { precision: 9, scale: 2 }).notNull(),
    issuedOn: date("issued_on").notNull(),
    dueOn: date("due_on").notNull(),
    /** Date de paiement. Vide tant que la facture n'est pas encaissée. */
    paidOn: date("paid_on"),
    /** Ordre de création, strictement croissant : départage deux factures de même échéance. */
    position: bigint("position", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("invoices_user_id_idx").on(t.userId),
    // La base refuse ce que la validation aurait dû arrêter.
    check("invoices_amount_check", sql`${t.amount} > 0`),
    check("invoices_due_check", sql`${t.dueOn} >= ${t.issuedOn}`),
    check("invoices_paid_check", sql`${t.paidOn} is null or ${t.paidOn} >= ${t.issuedOn}`),
  ],
);
