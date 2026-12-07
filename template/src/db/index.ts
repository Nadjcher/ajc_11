import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";
import { env } from "@/env";
import { logger } from "@/lib/logger";
import * as schema from "./schema";

/** Type commun aux deux pilotes : le code métier ne sait pas lequel tourne. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

/** Base Postgres embarquée, migrée. Sans dossier : en mémoire (tests). */
export async function createLocalDb(dataDir?: string): Promise<Db> {
  const db = drizzlePglite(new PGlite(dataDir), { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db as unknown as Db;
}

function createPostgresDb(url: string): Db {
  const pool = new Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5_000, idleTimeoutMillis: 30_000 });
  // Sans cet écouteur, une connexion inactive coupée (redémarrage de la base) ferait tomber le processus.
  pool.on("error", (error) => logger.error("db.pool", { error }));
  return drizzlePg(pool, { schema }) as unknown as Db;
}

type Holder = { db?: Promise<Db> };
// Sur globalThis : une seule connexion, même quand le rechargement à chaud réévalue ce module.
const holder = ((globalThis as { __db?: Holder }).__db ??= {});

/**
 * Connexion unique du processus, ouverte au premier appel.
 * Avec DATABASE_URL : Postgres, migré au déploiement par `npm run db:migrate`.
 * Sans : base embarquée, migrée à l'ouverture.
 */
export function getDb(): Promise<Db> {
  return (holder.db ??= open().catch((error) => {
    // Ne pas garder un échec en mémoire : la prochaine requête réessaie.
    holder.db = undefined;
    throw error;
  }));
}

async function open(): Promise<Db> {
  const { DATABASE_URL, PGLITE_DIR } = env();
  return DATABASE_URL ? createPostgresDb(DATABASE_URL) : createLocalDb(path.resolve(PGLITE_DIR));
}

/** Vérifie que la base répond et que le schéma est en place. Lève une erreur explicite sinon. */
export async function checkDb(db: Db): Promise<void> {
  const result: unknown = await db.execute(sql`select to_regclass('public.user') as t`);
  const rows = (Array.isArray(result) ? result : (result as { rows: unknown[] }).rows) as { t: string | null }[];
  if (!rows[0]?.t) throw new Error("Base non migrée : lancer `npm run db:migrate`.");
}
