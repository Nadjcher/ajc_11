import { z } from "zod";

const isLocal = (url: string) => ["localhost", "127.0.0.1"].includes(new URL(url).hostname);

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    /** URL publique de l'app, sans barre finale. */
    APP_URL: z.url().default("http://localhost:3000"),
    /** Secret de signature des sessions : `openssl rand -base64 32`. */
    AUTH_SECRET: z.string({ error: "AUTH_SECRET est obligatoire" }).min(32, "AUTH_SECRET doit faire au moins 32 caractères"),
    /** Postgres de production. Absent : base locale embarquée (PGlite). */
    DATABASE_URL: z.url().optional(),
    /** Dossier de la base locale embarquée. */
    PGLITE_DIR: z.string().default(".data/pglite"),
    /**
     * Adresses ou plages (CIDR) des proxys placés devant l'app, séparées par des virgules.
     * Nécessaire dès qu'il y en a plus d'un, pour retrouver la vraie adresse du client.
     */
    TRUSTED_PROXIES: z
      .string()
      .default("")
      .transform((v) => v.split(",").map((s) => s.trim()).filter(Boolean)),
    /** Clé de l'API Resend pour l'envoi des e-mails. Absente : les e-mails restent dans une boîte de test locale. */
    RESEND_API_KEY: z.string().min(1).optional(),
    /** Expéditeur des e-mails, par exemple `Mon SaaS <bonjour@exemple.fr>`. */
    MAIL_FROM: z.string().min(3).optional(),
    /** Paiement Stripe : les trois variables vont ensemble. Absentes : paiement simulé en local, désactivé en production. */
    STRIPE_SECRET_KEY: z.string().min(1).optional(),
    STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
    /** Identifiant du tarif de l'abonnement Pro (`price_…`). */
    STRIPE_PRICE_ID: z.string().min(1).optional(),
    /** Réservé aux tests de bout en bout, qui tournent en mode production sur http://localhost et base embarquée. */
    E2E_MODE: z.enum(["0", "1"]).default("0"),
  })
  .superRefine((e, ctx) => {
    const issue = (name: string, message: string) => ctx.addIssue({ code: "custom", path: [name], message });
    if (e.E2E_MODE === "1") {
      // Ce mode active des outils de test (boîte d'e-mails lisible, paiement simulé) : jamais sur une vraie adresse.
      if (!isLocal(e.APP_URL)) issue("E2E_MODE", "E2E_MODE n'est permis que sur localhost");
    }
    const stripe = [e.STRIPE_SECRET_KEY, e.STRIPE_WEBHOOK_SECRET, e.STRIPE_PRICE_ID].filter(Boolean).length;
    if (stripe !== 0 && stripe !== 3) {
      issue("STRIPE_SECRET_KEY", "STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET et STRIPE_PRICE_ID vont ensemble");
    }
    if (e.RESEND_API_KEY && !e.MAIL_FROM) issue("MAIL_FROM", "MAIL_FROM est obligatoire avec RESEND_API_KEY");
    if (e.NODE_ENV !== "production" || e.E2E_MODE === "1") return;
    if (!e.RESEND_API_KEY) issue("RESEND_API_KEY", "RESEND_API_KEY est obligatoire en production");
    if (!e.DATABASE_URL) {
      issue("DATABASE_URL", "DATABASE_URL est obligatoire en production");
    }
    if (!e.APP_URL.startsWith("https://")) {
      issue("APP_URL", "APP_URL doit être en https:// en production");
    }
  });

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join(".") || "env"} : ${i.message}`);
    throw new Error(`Configuration invalide :\n${lines.join("\n")}`);
  }
  return result.data;
}

let cached: Env | undefined;
/** Lue au premier appel, pas à l'import : `next build` n'a pas besoin des secrets. */
export function env(): Env {
  return (cached ??= parseEnv(process.env));
}

/**
 * Outils de test (boîte d'e-mails lisible, paiement simulé) : en développement ou en mode e2e, et
 * dans tous les cas uniquement sur localhost. Un déploiement lancé par erreur sans NODE_ENV=production
 * ne les expose donc pas.
 */
export function devToolsEnabled(e: Env = env()): boolean {
  return isLocal(e.APP_URL) && (e.NODE_ENV !== "production" || e.E2E_MODE === "1");
}
