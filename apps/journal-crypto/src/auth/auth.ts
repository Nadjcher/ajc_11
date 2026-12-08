import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { getDb, type Db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import { getMailer, type Mailer } from "@/lib/mail";
import { logger } from "@/lib/logger";
import { existingAccountEmail, resetPasswordEmail, verificationEmail } from "./emails";
import { MAX_NAME, MAX_PASSWORD, MIN_PASSWORD } from "./policy";
import { tooManyAttempts, tooManyMails } from "./throttle";

type Config = {
  baseURL: string;
  secret: string;
  mailer: Mailer;
  trustedProxies?: string[];
  /**
   * Reçoit chaque envoi d'e-mail en cours. La réponse HTTP ne l'attend pas : sinon sa durée
   * révélerait si un compte existe. En production, `getAuth()` le confie à `after()` de Next.js.
   */
  defer?: (work: Promise<void>) => void;
};

/** Séparé de `getAuth()` pour être testable sur une base en mémoire. */
export function createAuth(db: Db, { baseURL, secret, mailer, trustedProxies = [], defer = () => {} }: Config) {
  const send = (kind: string, mail: Parameters<Mailer["send"]>[0]) => {
    // Jamais l'adresse ni le lien dans le journal : seulement la nature de l'e-mail.
    const work = async () => {
      // Plafond par destinataire : au-delà, on se tait plutôt que de servir à inonder une boîte.
      if (await tooManyMails(db, mail.to)) return logger.warn("mail.plafond", { kind });
      await mailer.send(mail);
    };
    defer(work().catch((error) => logger.error("mail.échec", { kind, error })));
  };
  const invalidName = (value: unknown) => {
    const name = typeof value === "string" ? value.trim() : "";
    return name.length === 0 || name.length > MAX_NAME;
  };
  const nameError = () => new APIError("BAD_REQUEST", { message: `Le nom doit faire entre 1 et ${MAX_NAME} caractères.` });

  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD,
      maxPasswordLength: MAX_PASSWORD,
      // Pas de session tant que l'adresse n'est pas confirmée : on ne peut pas occuper l'adresse d'un autre,
      // et l'inscription répond de la même façon que l'adresse soit déjà prise ou non.
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }) => send("réinitialisation", resetPasswordEmail(user.email, url)),
      onExistingUserSignUp: async ({ user }) => send("compte-existant", existingAccountEmail(user.email, `${baseURL}/connexion`)),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: async ({ user, url }) => send("vérification", verificationEmail(user.email, url)),
    },
    // Par adresse de client, compteurs en base : valable avec plusieurs instances.
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        // Ces routes envoient un e-mail : on ne laisse pas s'en servir pour inonder une boîte.
        "/sign-up/email": { window: 60, max: 3 },
        "/request-password-reset": { window: 60, max: 3 },
        "/send-verification-email": { window: 60, max: 3 },
      },
    },
    advanced: trustedProxies.length > 0 ? { ipAddress: { trustedProxies } } : undefined,
    hooks: {
      // Par compte visé : tient même si l'attaquant change d'adresse à chaque essai.
      before: createAuthMiddleware(async (ctx) => {
        // Avant toute recherche du compte : la réponse ne doit pas dépendre de l'existence de l'adresse.
        if (ctx.path === "/sign-up/email" && invalidName((ctx.body as { name?: unknown } | undefined)?.name)) throw nameError();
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
            if (invalidName(user.name)) throw nameError();
            return { data: { ...user, name: user.name.trim() } };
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
    const { after } = await import("next/server");
    return createAuth(await getDb(), {
      baseURL: APP_URL,
      secret: AUTH_SECRET,
      trustedProxies: TRUSTED_PROXIES,
      mailer: getMailer(),
      // L'envoi se termine après la réponse, sans que l'hébergeur ne coupe la fonction avant.
      defer: (work) => after(() => work),
    });
  })().catch((error) => {
    // Ne pas garder un échec en mémoire : la prochaine requête réessaie.
    holder.auth = undefined;
    throw error;
  }));
}
