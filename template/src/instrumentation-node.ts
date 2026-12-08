import { checkDb, getDb } from "@/db";
import { env } from "@/env";
import { legalStartupError } from "@/legal/startup";
import { logger } from "@/lib/logger";

/**
 * Une app mal configurée, sans pages légales complètes, sans base ou non migrée s'arrête tout de suite,
 * au lieu d'annoncer qu'elle est prête puis d'échouer à chaque requête.
 */
export async function checkStartup() {
  try {
    const legal = legalStartupError(env());
    if (legal) throw new Error(legal);
    await checkDb(await getDb());
  } catch (error) {
    logger.error("démarrage", { error });
    process.exit(1);
  }
}
