import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";
import { checkDb, createLocalDb, type Db } from "@/db";
import { account, session, user } from "@/db/schema";
import { clearOutbox, outboxMailer, readOutbox } from "@/lib/mail/outbox";
import { createAuth } from "./auth";
import { MAX_ATTEMPTS, MAX_MAILS, tooManyAttempts, WINDOW_MINUTES } from "./throttle";

const ORIGIN = "http://localhost:3000";
const PASSWORD = "mot-de-passe-solide-42";

let db: Db;
let auth: ReturnType<typeof createAuth>;
let ip = 0;
const pending: Promise<void>[] = [];

beforeAll(async () => {
  db = await createLocalDb();
  auth = createAuth(db, { baseURL: ORIGIN, secret: "x".repeat(40), mailer: outboxMailer(), defer: (work) => pending.push(work) });
});
beforeEach(clearOutbox);

/** Appelle l'API comme un navigateur : par HTTP, donc avec tous les contrôles actifs. */
async function call(method: "GET" | "POST", path: string, body?: unknown, headers: Record<string, string> = {}) {
  const response = await auth.handler(
    new Request(path.startsWith("http") ? path : `${ORIGIN}/api/auth${path}`, {
      method,
      headers: { "content-type": "application/json", origin: ORIGIN, "x-forwarded-for": `10.0.${Math.floor(++ip / 250)}.${ip % 250}`, ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  await Promise.all(pending.splice(0));
  return response;
}
const post = (path: string, body: unknown, headers?: Record<string, string>) => call("POST", path, body, headers);

function linkIn(to: string, subject: RegExp): string {
  const mail = readOutbox(to).findLast((m) => subject.test(m.subject));
  const link = mail?.text.match(/https?:\/\/\S+/)?.[0];
  if (!link) throw new Error(`Aucun e-mail « ${subject} » avec un lien pour ${to}`);
  return link;
}

async function signUpVerified(name: string, email: string) {
  expect((await post("/sign-up/email", { name, email, password: PASSWORD })).status).toBe(200);
  const response = await call("GET", linkIn(email, /Confirmez/));
  expect(response.status).toBeLessThan(400);
}

const sessionsOf = async (email: string) => {
  const [row] = await db.select().from(user).where(eq(user.email, email));
  return db.select().from(session).where(eq(session.userId, row.id));
};

test("la base migrée passe le contrôle de démarrage", async () => {
  await expect(checkDb(db)).resolves.toBeUndefined();
});

describe("inscription", () => {
  test("le mot de passe est stocké haché, jamais en clair", async () => {
    const response = await post("/sign-up/email", { name: "Alice", email: "alice@test.local", password: PASSWORD });
    expect(response.status).toBe(200);

    const [alice] = await db.select().from(user).where(eq(user.email, "alice@test.local"));
    const [stored] = await db.select().from(account).where(eq(account.userId, alice.id));
    expect(stored.password).toBeTruthy();
    expect(stored.password).not.toContain(PASSWORD);
    expect(JSON.stringify(await response.json())).not.toContain(PASSWORD);
  });

  test("pas de session ni de connexion tant que l'adresse n'est pas confirmée", async () => {
    const signUp = await post("/sign-up/email", { name: "Dan", email: "dan@test.local", password: PASSWORD });
    expect(signUp.headers.get("set-cookie") ?? "").not.toContain("session_token");
    expect(await sessionsOf("dan@test.local")).toHaveLength(0);

    const signIn = await post("/sign-in/email", { email: "dan@test.local", password: PASSWORD });
    expect(signIn.status).toBe(403);
    expect(await sessionsOf("dan@test.local")).toHaveLength(0);
  });

  test("le lien reçu par e-mail confirme l'adresse et ouvre une session", async () => {
    await signUpVerified("Eva", "eva@test.local");
    const [eva] = await db.select().from(user).where(eq(user.email, "eva@test.local"));
    expect(eva.emailVerified).toBe(true);
    expect(await sessionsOf("eva@test.local")).toHaveLength(1);
    expect((await post("/sign-in/email", { email: "eva@test.local", password: PASSWORD })).status).toBe(200);
  });

  test("un lien de confirmation falsifié est refusé", async () => {
    await post("/sign-up/email", { name: "Fay", email: "fay@test.local", password: PASSWORD });
    const forged = linkIn("fay@test.local", /Confirmez/).replace(/token=[^&]{12}/, "token=AAAAAAAAAAAA");
    await call("GET", forged);
    const [fay] = await db.select().from(user).where(eq(user.email, "fay@test.local"));
    expect(fay.emailVerified).toBe(false);
  });

  test("une adresse déjà prise reçoit la même réponse qu'une adresse libre, et son titulaire est prévenu", async () => {
    await signUpVerified("Gus", "gus@test.local");
    clearOutbox();

    const taken = await post("/sign-up/email", { name: "Intrus", email: "gus@test.local", password: "autre-mot-de-passe-1" });
    const free = await post("/sign-up/email", { name: "Libre", email: "libre@test.local", password: PASSWORD });
    expect(taken.status).toBe(free.status);
    expect(Object.keys(await taken.json()).sort()).toEqual(Object.keys(await free.json()).sort());

    expect(readOutbox("gus@test.local").map((m) => m.subject)).toEqual([expect.stringMatching(/déjà un compte/)]);
    // Le mot de passe du titulaire n'a pas changé.
    expect((await post("/sign-in/email", { email: "gus@test.local", password: PASSWORD })).status).toBe(200);
    expect((await post("/sign-in/email", { email: "gus@test.local", password: "autre-mot-de-passe-1" })).status).toBe(401);
  });

  test("le nom est borné et nettoyé par le serveur", async () => {
    const tooLong = await post("/sign-up/email", { name: "x".repeat(81), email: "long@test.local", password: PASSWORD });
    expect(tooLong.status).toBe(400);
    const blank = await post("/sign-up/email", { name: "   ", email: "vide@test.local", password: PASSWORD });
    expect(blank.status).toBe(400);
    expect(await db.select().from(user).where(eq(user.email, "long@test.local"))).toHaveLength(0);

    await post("/sign-up/email", { name: "  Bob  ", email: "bob@test.local", password: PASSWORD });
    const [bob] = await db.select().from(user).where(eq(user.email, "bob@test.local"));
    expect(bob.name).toBe("Bob");
  });

  test("un nom invalide est refusé de la même façon que l'adresse soit déjà prise ou non", async () => {
    await signUpVerified("Ines", "ines@test.local");
    clearOutbox();
    for (const name of ["", "x".repeat(81)]) {
      const taken = await post("/sign-up/email", { name, email: "ines@test.local", password: PASSWORD });
      const free = await post("/sign-up/email", { name, email: "jamais-vu@test.local", password: PASSWORD });
      expect(taken.status).toBe(400);
      expect(free.status).toBe(400);
      expect(await taken.json()).toEqual(await free.json());
    }
    expect(readOutbox("ines@test.local")).toEqual([]);
  });

  test("une même boîte ne reçoit qu'un nombre limité d'e-mails, même si les demandes viennent d'adresses différentes", async () => {
    await signUpVerified("Jade", "jade@test.local");
    clearOutbox();
    for (let i = 0; i < MAX_MAILS + 4; i++) {
      expect((await post("/sign-up/email", { name: "Intrus", email: "jade@test.local", password: PASSWORD })).status).toBe(200);
    }
    // L'e-mail de confirmation de l'inscription compte pour un.
    expect(readOutbox("jade@test.local")).toHaveLength(MAX_MAILS - 1);
  });

  test("un mot de passe trop court est refusé par le serveur", async () => {
    const response = await post("/sign-up/email", { name: "Court", email: "court@test.local", password: "court" });
    expect(response.status).toBe(400);
  });
});

describe("mot de passe oublié", () => {
  test("le lien reçu permet de changer le mot de passe, une seule fois, et ferme les sessions ouvertes", async () => {
    await signUpVerified("Hal", "hal@test.local");
    expect(await sessionsOf("hal@test.local")).toHaveLength(1);

    expect((await post("/request-password-reset", { email: "hal@test.local", redirectTo: "/reinitialisation" })).status).toBe(200);
    const redirect = await call("GET", linkIn("hal@test.local", /Réinitialisez/));
    const token = new URL(redirect.headers.get("location")!, ORIGIN).searchParams.get("token")!;
    expect(token).toBeTruthy();

    const nouveau = "nouveau-mot-de-passe-77";
    expect((await post("/reset-password", { newPassword: nouveau, token })).status).toBe(200);
    expect(await sessionsOf("hal@test.local")).toHaveLength(0);
    expect((await post("/sign-in/email", { email: "hal@test.local", password: PASSWORD })).status).toBe(401);
    expect((await post("/sign-in/email", { email: "hal@test.local", password: nouveau })).status).toBe(200);

    // Le lien ne sert qu'une fois.
    expect((await post("/reset-password", { newPassword: "encore-un-autre-88", token })).status).toBe(400);
  });

  test("une adresse inconnue reçoit la même réponse, sans e-mail", async () => {
    const known = await post("/request-password-reset", { email: "hal@test.local", redirectTo: "/reinitialisation" });
    const unknown = await post("/request-password-reset", { email: "nul@test.local", redirectTo: "/reinitialisation" });
    expect(unknown.status).toBe(known.status);
    expect(await unknown.json()).toEqual(await known.json());
    expect(readOutbox("nul@test.local")).toEqual([]);
  });

  test("un jeton inventé est refusé", async () => {
    expect((await post("/reset-password", { newPassword: "peu-importe-123", token: "jeton-inventé" })).status).toBe(400);
  });

  test("les demandes répétées depuis une même adresse sont bloquées", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) {
      const response = await post("/request-password-reset", { email: "hal@test.local", redirectTo: "/reinitialisation" }, { "x-forwarded-for": "10.8.8.8" });
      statuses.push(response.status);
    }
    expect(statuses.slice(0, 3)).toEqual([200, 200, 200]);
    expect(statuses.slice(3)).toEqual([429, 429]);
  });
});

describe("connexion", () => {
  test("bon mot de passe accepté, mauvais refusé, compte inconnu indiscernable", async () => {
    await signUpVerified("Chloé", "chloe@test.local");
    expect((await post("/sign-in/email", { email: "chloe@test.local", password: PASSWORD })).status).toBe(200);

    const wrong = await post("/sign-in/email", { email: "chloe@test.local", password: "mauvais-mot-de-passe" });
    const unknown = await post("/sign-in/email", { email: "personne@test.local", password: PASSWORD });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(await wrong.json()).toEqual(await unknown.json());
  });

  // Le refus des requêtes venues d'une autre origine est vérifié en conditions réelles dans e2e/comptes.spec.ts :
  // la bibliothèque désactive ce contrôle quand NODE_ENV vaut "test".

  test("les essais répétés sur un même compte sont bloqués, même en changeant d'adresse à chaque fois", async () => {
    await signUpVerified("Cible", "cible@test.local");
    const statuses: number[] = [];
    for (let i = 0; i < MAX_ATTEMPTS + 2; i++) {
      statuses.push((await post("/sign-in/email", { email: "Cible@test.local", password: `essai-${i}` })).status);
    }
    expect(statuses.slice(0, MAX_ATTEMPTS)).toEqual(Array(MAX_ATTEMPTS).fill(401));
    expect(statuses.slice(MAX_ATTEMPTS)).toEqual([429, 429]);

    // Même le bon mot de passe attend la fin de la fenêtre : le blocage ne renseigne pas l'attaquant.
    expect((await post("/sign-in/email", { email: "cible@test.local", password: PASSWORD })).status).toBe(429);
    // Les autres comptes ne sont pas touchés.
    expect((await post("/sign-in/email", { email: "chloe@test.local", password: PASSWORD })).status).toBe(200);
  });

  test("les essais répétés depuis une même adresse sont bloqués, quel que soit le compte", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const response = await post("/sign-in/email", { email: `inconnu-${i}@test.local`, password: PASSWORD }, { "x-forwarded-for": "10.9.9.9" });
      statuses.push(response.status);
    }
    expect(statuses[0]).toBe(401);
    expect(statuses).toContain(429);
  });
});

describe("compteur par compte", () => {
  test("repart de zéro après la fenêtre", async () => {
    const start = new Date("2030-01-01T00:00:00Z");
    for (let i = 0; i < MAX_ATTEMPTS; i++) expect(await tooManyAttempts(db, "fenetre@test.local", start)).toBe(false);
    expect(await tooManyAttempts(db, "fenetre@test.local", start)).toBe(true);

    const justBefore = new Date(start.getTime() + WINDOW_MINUTES * 60_000 - 1_000);
    expect(await tooManyAttempts(db, "fenetre@test.local", justBefore)).toBe(true);
    const after = new Date(start.getTime() + WINDOW_MINUTES * 60_000 + 1_000);
    expect(await tooManyAttempts(db, "fenetre@test.local", after)).toBe(false);
  });

  test("ignore la casse et les espaces de l'e-mail", async () => {
    const at = new Date("2031-01-01T00:00:00Z");
    for (let i = 0; i < MAX_ATTEMPTS; i++) await tooManyAttempts(db, "Casse@Test.local", at);
    expect(await tooManyAttempts(db, "  casse@test.LOCAL ", at)).toBe(true);
  });
});
