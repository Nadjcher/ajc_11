// Accès aux données des trades. Chaque fonction exige l'identifiant de l'utilisateur
// et filtre dessus : il n'existe aucun moyen de lire ou de modifier le trade d'un autre.
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { MISTAKES, type Mistake, type Side, type TradeInput } from "./input";
import { trades } from "./table";

/**
 * Résultat d'un trade, calculé par la base en décimal exact puis arrondi au centime.
 * Position longue (achat) : sortie − entrée. Position courte (vente à découvert) : entrée − sortie. Frais déduits dans les deux cas.
 * Tout le bilan part de ce montant au centime, celui que la liste affiche : le total du bilan
 * est donc toujours la somme exacte des résultats visibles, et un trade affiché 0,00 est neutre.
 */
const result = sql`round((case when ${trades.side} = 'achat'
  then (${trades.exitPrice} - ${trades.entryPrice}) * ${trades.quantity}
  else (${trades.entryPrice} - ${trades.exitPrice}) * ${trades.quantity} end) - ${trades.fees}, 2)`;
const money = (expression: unknown) => sql<string>`round(coalesce(${expression}, 0), 2)::text`;

const columns = {
  id: trades.id,
  pair: trades.pair,
  side: sql<Side>`${trades.side}`,
  entryPrice: trades.entryPrice,
  exitPrice: trades.exitPrice,
  quantity: trades.quantity,
  fees: trades.fees,
  tradedOn: trades.tradedOn,
  reason: trades.reason,
  mistake: sql<Mistake>`${trades.mistake}`,
  result: money(result),
};

export type Trade = {
  id: string;
  pair: string;
  side: Side;
  entryPrice: string;
  exitPrice: string;
  quantity: string;
  fees: string;
  tradedOn: string;
  reason: string;
  mistake: Mistake;
  /** Frais déduits. Texte décimal à deux décimales, par exemple "-20.00". */
  result: string;
};

export function listTrades(db: Db, userId: string): Promise<Trade[]> {
  return db
    .select(columns)
    .from(trades)
    .where(eq(trades.userId, userId))
    .orderBy(desc(trades.tradedOn), desc(trades.position));
}

/** Renvoie null si le trade n'existe pas ou appartient à quelqu'un d'autre. */
export async function getTrade(db: Db, userId: string, id: string): Promise<Trade | null> {
  const [row] = await db.select(columns).from(trades).where(and(eq(trades.id, id), eq(trades.userId, userId)));
  return row ?? null;
}

/**
 * Note un trade. Avec `limit`, renvoie "limite" si l'utilisateur en a déjà autant.
 * La limite compte les trades existants : en supprimer un libère une place.
 * Le compte et l'insertion sont sérialisés par utilisateur : deux requêtes simultanées ne dépassent pas la limite.
 */
export function createTrade(db: Db, userId: string, input: TradeInput, limit?: number): Promise<Trade | "limite"> {
  return db.transaction(async (tx) => {
    if (limit !== undefined) {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
      const [{ total }] = await tx.select({ total: count() }).from(trades).where(eq(trades.userId, userId));
      if (total >= limit) return "limite";
    }
    const [row] = await tx.insert(trades).values({ userId, ...input }).returning(columns);
    return row;
  });
}

/** Renvoie false si le trade n'existe pas ou appartient à quelqu'un d'autre. */
export async function updateTrade(db: Db, userId: string, id: string, input: TradeInput): Promise<boolean> {
  const rows = await db
    .update(trades)
    .set(input)
    .where(and(eq(trades.id, id), eq(trades.userId, userId)))
    .returning({ id: trades.id });
  return rows.length > 0;
}

/** Renvoie false si le trade n'existe pas ou appartient à quelqu'un d'autre. */
export async function deleteTrade(db: Db, userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(trades)
    .where(and(eq(trades.id, id), eq(trades.userId, userId)))
    .returning({ id: trades.id });
  return rows.length > 0;
}

export type Summary = {
  count: number;
  total: string;
  /** Pourcentage entier de trades gagnants. */
  winRate: number;
  /** Null sans trade gagnant : une moyenne de rien ne s'affiche pas `0,00`. */
  averageGain: string | null;
  /** Null sans trade perdant. */
  averageLoss: string | null;
  /** Gain moyen ÷ perte moyenne en valeur absolue, deux décimales. Null sans trade gagnant ou sans trade perdant. */
  ratio: string | null;
  /** Une ligne par type d'erreur rencontré, dans l'ordre de la liste. */
  byMistake: { mistake: Mistake; count: number; total: string }[];
};

/** Bilan des trades de l'utilisateur. Tous les calculs sont faits par la base, en décimal exact. */
export async function getSummary(db: Db, userId: string): Promise<Summary> {
  const mine = eq(trades.userId, userId);
  const [overall] = await db
    .select({
      count: count(),
      wins: sql<number>`count(*) filter (where ${result} > 0)::int`,
      total: money(sql`sum(${result})`),
      averageGain: sql<string | null>`round(avg(${result}) filter (where ${result} > 0), 2)::text`,
      averageLoss: sql<string | null>`round(avg(${result}) filter (where ${result} < 0), 2)::text`,
      // Les moyennes sont arrondies au centime avant la division : le rapport se recalcule à la main à partir de ce qui est affiché.
      ratio: sql<string | null>`round(round(avg(${result}) filter (where ${result} > 0), 2) / nullif(abs(round(avg(${result}) filter (where ${result} < 0), 2)), 0), 2)::text`,
    })
    .from(trades)
    .where(mine);
  const groups = await db
    .select({ mistake: sql<Mistake>`${trades.mistake}`, count: count(), total: money(sql`sum(${result})`) })
    .from(trades)
    .where(mine)
    .groupBy(trades.mistake);

  return {
    count: overall.count,
    total: overall.total,
    winRate: overall.count === 0 ? 0 : Math.round((100 * overall.wins) / overall.count),
    averageGain: overall.averageGain,
    averageLoss: overall.averageLoss,
    ratio: overall.ratio,
    byMistake: MISTAKES.flatMap((mistake) => groups.filter((group) => group.mistake === mistake)),
  };
}
