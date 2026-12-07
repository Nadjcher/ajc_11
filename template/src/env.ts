import { z } from "zod";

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
    /** Réservé aux tests de bout en bout, qui tournent en mode production sur http://localhost et base embarquée. */
    E2E_MODE: z.enum(["0", "1"]).default("0"),
  })
  .superRefine((e, ctx) => {
    if (e.NODE_ENV !== "production" || e.E2E_MODE === "1") return;
    if (!e.DATABASE_URL) {
      ctx.addIssue({ code: "custom", path: ["DATABASE_URL"], message: "DATABASE_URL est obligatoire en production" });
    }
    if (!e.APP_URL.startsWith("https://")) {
      ctx.addIssue({ code: "custom", path: ["APP_URL"], message: "APP_URL doit être en https:// en production" });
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
