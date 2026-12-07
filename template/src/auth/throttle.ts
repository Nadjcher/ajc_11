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
export function tooManyAttempts(db: Db, email: string, now = new Date()): Promise<boolean> {
  return over(db, "", email, MAX_ATTEMPTS, WINDOW_MINUTES, now);
}

export const MAX_MAILS = 5;
export const MAIL_WINDOW_MINUTES = 60;

/**
 * Compte un e-mail destiné à cette adresse et dit si la limite est dépassée. Empêche de se servir
 * de l'inscription ou du mot de passe oublié pour inonder la boîte de quelqu'un, d'où que viennent les demandes.
 */
export function tooManyMails(db: Db, email: string, now = new Date()): Promise<boolean> {
  return over(db, "mail:", email, MAX_MAILS, MAIL_WINDOW_MINUTES, now);
}

async function over(db: Db, scope: string, email: string, max: number, windowMinutes: number, now: Date): Promise<boolean> {
  const key = createHash("sha256").update(scope + email.trim().toLowerCase()).digest("hex");
  const at = now.toISOString();
  const cutoff = new Date(now.getTime() - windowMinutes * 60_000).toISOString();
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
  return row.count > max;
}
