import type { Env } from "@/env";
import { legalMissing } from "./config";

/**
 * Une app ouverte au public sans identité d'éditeur ni conditions complètes est en infraction :
 * en production, elle refuse de démarrer tant que src/legal/config.ts contient un champ à compléter.
 */
export function legalStartupError(e: Pick<Env, "NODE_ENV" | "E2E_MODE">, missing = legalMissing()): string | null {
  if (e.NODE_ENV !== "production" || e.E2E_MODE === "1" || missing.length === 0) return null;
  return `Pages légales incomplètes : renseigner ${missing.join(", ")} dans src/legal/config.ts.`;
}
