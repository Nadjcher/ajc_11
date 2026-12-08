import { sql } from "drizzle-orm";
import { bigint, check, date, index, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/db/auth-schema";

/** Un trade clôturé. Le résultat n'est pas stocké : il se calcule à partir des prix, de la quantité et des frais. */
export const trades = pgTable(
  "trades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    pair: text("pair").notNull(),
    side: text("side").notNull(),
    // Décimaux exacts : pas de nombres flottants pour de l'argent.
    entryPrice: numeric("entry_price", { precision: 28, scale: 8 }).notNull(),
    exitPrice: numeric("exit_price", { precision: 28, scale: 8 }).notNull(),
    quantity: numeric("quantity", { precision: 28, scale: 8 }).notNull(),
    /** Total des frais du trade, dans la monnaie des prix. Zéro quand l'utilisateur ne les a pas saisis. */
    fees: numeric("fees", { precision: 28, scale: 8 }).notNull().default("0"),
    tradedOn: date("traded_on").notNull(),
    reason: text("reason").notNull().default(""),
    mistake: text("mistake").notNull().default("aucune"),
    /** Ordre de création, strictement croissant : départage deux trades du même jour. */
    position: bigint("position", { mode: "number" }).generatedAlwaysAsIdentity().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("trades_user_id_idx").on(t.userId),
    // La base refuse ce que la validation aurait dû arrêter.
    check("trades_side_check", sql`${t.side} in ('achat', 'vente')`),
    check("trades_positive_check", sql`${t.entryPrice} > 0 and ${t.exitPrice} > 0 and ${t.quantity} > 0`),
    check("trades_fees_check", sql`${t.fees} >= 0`),
  ],
);
