import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, test } from "vitest";
import { checkDb, createLocalDb, type Db } from "@/db";
import { account, user } from "@/db/schema";
import { createAuth } from "./auth";
import { MAX_ATTEMPTS, tooManyAttempts, WINDOW_MINUTES } from "./throttle";

const ORIGIN = "http://localhost:3000";
const PASSWORD = "mot-de-passe-solide-42";

let db: Db;
let auth: ReturnType<typeof createAuth>;
let ip = 0;

beforeAll(async () => {
  db = await createLocalDb();
  auth = createAuth(db, { baseURL: ORIGIN, secret: "x".repeat(40) });
});

/** Appelle l'API comme un navigateur : par HTTP, donc avec tous les contrôles actifs. */
function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return auth.handler(
    new Request(`${ORIGIN}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, "x-forwarded-for": `10.0.0.${++ip}`, ...headers },
      body: JSON.stringify(body),
    }),
  );
}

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

  test("un mot de passe trop court est refusé par le serveur", async () => {
    const response = await post("/sign-up/email", { name: "Court", email: "court@test.local", password: "court" });
    expect(response.status).toBe(400);
  });
});

describe("connexion", () => {
  test("bon mot de passe accepté, mauvais refusé, compte inconnu indiscernable", async () => {
    await post("/sign-up/email", { name: "Chloé", email: "chloe@test.local", password: PASSWORD });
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
    await post("/sign-up/email", { name: "Cible", email: "cible@test.local", password: PASSWORD });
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
