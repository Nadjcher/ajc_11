import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { eq } from "drizzle-orm";
import { getDb, type Db } from "@/db";
import * as schema from "@/db/schema";
import { TERMS_VERSION } from "@/legal/config";
import { env } from "@/env";
import { getMailer, type Mailer } from "@/lib/mail";
import { logger } from "@/lib/logger";
import { existingAccountEmail, resetPasswordEmail, verificationEmail } from "./emails";
import { MAX_NAME, MAX_PASSWORD, MIN_PASSWORD } from "./policy";
import { forgetThrottle, tooManyAttempts, tooManyMails, tooManyPasswordChecks } from "./throttle";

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
  /**
   * Appelé avant la suppression d'un compte, pour ce qui vit hors de la base (abonnement chez le
   * fournisseur de paiement). S'il échoue, le compte n'est pas supprimé.
   */
  beforeDeleteUser?: (userId: string) => Promise<void>;
};

/** Routes où un utilisateur connecté fournit son mot de passe actuel. */
const PASSWORD_CHECKS = ["/delete-user", "/change-password", "/verify-password"];

/** Séparé de `getAuth()` pour être testable sur une base en mémoire. */
export function createAuth(db: Db, { baseURL, secret, mailer, trustedProxies = [], defer = () => {}, beforeDeleteUser }: Config) {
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
    user: {
      additionalFields: {
        // Preuve d'acceptation : jamais inscriptible par le client, ni à l'inscription ni par la suite.
        // Le formulaire envoie `acceptedTerms` (hors de ce schéma), contrôlé plus bas ; le serveur écrit les deux champs.
        termsVersion: { type: "string", required: false, input: false },
        termsAcceptedAt: { type: "date", required: false, input: false },
      },
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => {
          try {
            await beforeDeleteUser?.(user.id);
          } catch (error) {
            logger.error("compte.suppression", { error });
            throw new APIError("INTERNAL_SERVER_ERROR", {
              code: "DELETE_BLOCKED",
              message: "La résiliation de l'abonnement a échoué : le compte n'a pas été supprimé.",
            });
          }
        },
        // Les données métier partent avec le compte par cascade en base ; restent les jetons en attente.
        afterDelete: async (user) => {
          await db.delete(schema.verification).where(eq(schema.verification.value, user.id));
          await forgetThrottle(db, user);
          logger.info("compte.supprimé");
        },
      },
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
        const body = (ctx.body ?? {}) as Record<string, unknown>;
        if (ctx.path === "/sign-up/email") {
          if (invalidName(body.name)) throw nameError();
          // Pas de compte sans acceptation des conditions en vigueur, quel que soit le client qui appelle.
          if (body.acceptedTerms !== TERMS_VERSION) {
            throw new APIError("BAD_REQUEST", { code: "TERMS_NOT_ACCEPTED", message: "Vous devez accepter les conditions générales." });
          }
        }
        // Même règle qu'à l'inscription quand un utilisateur connecté change son nom.
        if (ctx.path === "/update-user" && "name" in body && invalidName(body.name)) throw nameError();
        // La bibliothèque accepte une suppression sans mot de passe si la session est récente : ici, jamais.
        if (ctx.path === "/delete-user" && (typeof body.password !== "string" || body.password === "" || body.token !== undefined)) {
          throw new APIError("BAD_REQUEST", { code: "PASSWORD_REQUIRED", message: "Le mot de passe est obligatoire." });
        }
        // Toute route qui teste le mot de passe d'un utilisateur connecté partage un compteur par compte :
        // une session volée ne permet pas de chercher le mot de passe, même en changeant d'adresse.
        // Compteur distinct de celui de la connexion : un tiers ne peut pas le remplir de l'extérieur.
        if (PASSWORD_CHECKS.includes(ctx.path)) {
          const current = await getSessionFromCtx(ctx);
          if (current && (await tooManyPasswordChecks(db, current.user.id))) {
            throw new APIError("TOO_MANY_REQUESTS", { message: "Trop de tentatives pour ce compte." });
          }
        }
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
            // La preuve d'acceptation est écrite par le serveur : la version en vigueur et l'heure du serveur.
            return { data: { ...user, name: user.name.trim(), termsVersion: TERMS_VERSION, termsAcceptedAt: new Date() } };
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
      beforeDeleteUser: async (userId) => {
        const { cancelSubscriptionsOf } = await import("@/features/account/delete");
        await cancelSubscriptionsOf(await getDb(), userId, (await import("@/lib/billing")).getBilling());
      },
      // L'envoi se termine après la réponse, sans que l'hébergeur ne coupe la fonction avant.
      defer: (work) => after(() => work),
    });
  })().catch((error) => {
    // Ne pas garder un échec en mémoire : la prochaine requête réessaie.
    holder.auth = undefined;
    throw error;
  }));
}
