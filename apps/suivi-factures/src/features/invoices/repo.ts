// Accès aux données des factures. Chaque fonction exige l'identifiant de l'utilisateur
// et filtre dessus : il n'existe aucun moyen de lire ou de modifier la facture d'un autre.
import { and, count, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import type { InvoiceInput } from "./input";
import { invoices } from "./table";

const columns = {
  id: invoices.id,
  client: invoices.client,
  number: invoices.number,
  amount: invoices.amount,
  issuedOn: invoices.issuedOn,
  dueOn: invoices.dueOn,
  paidOn: invoices.paidOn,
};

export type Invoice = {
  id: string;
  client: string;
  number: string;
  /** Texte décimal à deux décimales, par exemple "1200.00". */
  amount: string;
  issuedOn: string;
  dueOn: string;
  paidOn: string | null;
};

/**
 * D'abord les factures non encaissées, de l'échéance la plus ancienne à la plus lointaine
 * (les plus en retard en tête) ; puis les encaissées, du paiement le plus récent au plus ancien.
 */
export function listInvoices(db: Db, userId: string): Promise<Invoice[]> {
  return db
    .select(columns)
    .from(invoices)
    .where(eq(invoices.userId, userId))
    .orderBy(
      sql`(${invoices.paidOn} is not null)`,
      sql`case when ${invoices.paidOn} is null then ${invoices.dueOn} end`,
      sql`${invoices.paidOn} desc nulls last`,
      invoices.position,
    );
}

/** Renvoie null si la facture n'existe pas ou appartient à quelqu'un d'autre. */
export async function getInvoice(db: Db, userId: string, id: string): Promise<Invoice | null> {
  const [row] = await db.select(columns).from(invoices).where(and(eq(invoices.id, id), eq(invoices.userId, userId)));
  return row ?? null;
}

export type Totals = { pending: string; late: string };

/**
 * Totaux en attente et en retard au jour `day`, calculés par la base en décimal exact.
 * Les deux s'excluent ; les factures encaissées n'entrent dans aucun.
 */
export async function getTotals(db: Db, userId: string, day: string): Promise<Totals> {
  const [row] = await db
    .select({
      pending: sql<string>`coalesce(sum(${invoices.amount}) filter (where ${invoices.paidOn} is null and ${invoices.dueOn} >= ${day}::date), 0)::numeric(12,2)::text`,
      late: sql<string>`coalesce(sum(${invoices.amount}) filter (where ${invoices.paidOn} is null and ${invoices.dueOn} < ${day}::date), 0)::numeric(12,2)::text`,
    })
    .from(invoices)
    .where(eq(invoices.userId, userId));
  return row;
}

/**
 * Enregistre une facture. Avec `limit`, renvoie "limite" si l'utilisateur en a déjà autant.
 * La limite compte les factures présentes, encaissées comprises : en supprimer une libère une place.
 * Le compte et l'insertion sont sérialisés par utilisateur : deux requêtes simultanées ne dépassent pas la limite.
 */
export function createInvoice(db: Db, userId: string, input: InvoiceInput, limit?: number): Promise<Invoice | "limite"> {
  return db.transaction(async (tx) => {
    if (limit !== undefined) {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
      const [{ total }] = await tx.select({ total: count() }).from(invoices).where(eq(invoices.userId, userId));
      if (total >= limit) return "limite";
    }
    const [row] = await tx.insert(invoices).values({ userId, ...input }).returning(columns);
    return row;
  });
}

/** Renvoie false si la facture n'existe pas ou appartient à quelqu'un d'autre. */
export async function updateInvoice(db: Db, userId: string, id: string, input: InvoiceInput): Promise<boolean> {
  const rows = await db
    .update(invoices)
    .set(input)
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId)))
    .returning({ id: invoices.id });
  return rows.length > 0;
}

/** Marque la facture encaissée à cette date. Renvoie false si elle n'existe pas ou appartient à quelqu'un d'autre. */
export async function markPaid(db: Db, userId: string, id: string, paidOn: string): Promise<boolean> {
  const rows = await db
    .update(invoices)
    .set({ paidOn })
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId)))
    .returning({ id: invoices.id });
  return rows.length > 0;
}

/** Renvoie false si la facture n'existe pas ou appartient à quelqu'un d'autre. */
export async function deleteInvoice(db: Db, userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(invoices)
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId)))
    .returning({ id: invoices.id });
  return rows.length > 0;
}
