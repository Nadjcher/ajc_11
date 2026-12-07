import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { getDb, type Db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import { MAX_NAME, MAX_PASSWORD, MIN_PASSWORD } from "./policy";
import { tooManyAttempts } from "./throttle";

type Config = { baseURL: string; secret: string; trustedProxies?: string[] };

/** Séparé de `getAuth()` pour être testable sur une base en mémoire. */
export function createAuth(db: Db, { baseURL, secret, trustedProxies = [] }: Config) {
  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: MIN_PASSWORD, maxPasswordLength: MAX_PASSWORD },
    // Par adresse de client, compteurs en base : valable avec plusieurs instances.
    rateLimit: { enabled: true, storage: "database" },
    advanced: trustedProxies.length > 0 ? { ipAddress: { trustedProxies } } : undefined,
    hooks: {
      // Par compte visé : tient même si l'attaquant change d'adresse à chaque essai.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/email") return;
        const email = (ctx.body as { email?: unknown } | undefined)?.email;
        if (typeof email === "string" && (await tooManyAttempts(db, email))) {
          throw new APIError("TOO_MANY_REQUESTS", { message: "Trop de tentatives pour ce compte." });
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          // Le formulaire borne déjà le nom ; le serveur ne fait pas confiance au formulaire.
          before: async (user) => {
            const name = typeof user.name === "string" ? user.name.trim() : "";
            if (name.length === 0 || name.length > MAX_NAME) {
              throw new APIError("BAD_REQUEST", { message: `Le nom doit faire entre 1 et ${MAX_NAME} caractères.` });
            }
            return { data: { ...user, name } };
          },
        },
      },
    },
  });
}

type Auth = ReturnType<typeof createAuth>;
const holder = ((globalThis as { __auth?: { auth?: Promise<Auth> } }).__auth ??= {});

export function getAuth(): Promise<Auth> {
  return (holder.auth ??= (async () => {
    const { APP_URL, AUTH_SECRET, TRUSTED_PROXIES } = env();
    return createAuth(await getDb(), { baseURL: APP_URL, secret: AUTH_SECRET, trustedProxies: TRUSTED_PROXIES });
  })().catch((error) => {
    // Ne pas garder un échec en mémoire : la prochaine requête réessaie.
    holder.auth = undefined;
    throw error;
  }));
}
