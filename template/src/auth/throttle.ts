import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { authThrottle } from "@/db/auth-schema";

export const MAX_ATTEMPTS = 10;
export const WINDOW_MINUTES = 15;

/**
 * Compte une tentative de connexion visant cet e-mail et dit si la limite est dépassée.
 * Indépendant de l'adresse du client : changer d'adresse ne remet pas le compteur à zéro.
 * La clé est une empreinte, pour ne pas stocker les e-mails de personnes sans compte.
 */
export async function tooManyAttempts(db: Db, email: string, now = new Date()): Promise<boolean> {
  const key = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  const at = now.toISOString();
  const cutoff = new Date(now.getTime() - WINDOW_MINUTES * 60_000).toISOString();
  const expired = sql`${authThrottle.windowStart} < ${cutoff}::timestamptz`;

  // Une seule instruction : deux tentatives simultanées ne peuvent pas se partager un compteur.
  const [row] = await db
    .insert(authThrottle)
    .values({ key, count: 1, windowStart: now })
    .onConflictDoUpdate({
      target: authThrottle.key,
      set: {
        count: sql`case when ${expired} then 1 else ${authThrottle.count} + 1 end`,
        windowStart: sql`case when ${expired} then ${at}::timestamptz else ${authThrottle.windowStart} end`,
      },
    })
    .returning({ count: authThrottle.count });
  return row.count > MAX_ATTEMPTS;
}
