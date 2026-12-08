import { getTableColumns, getTableName, is } from "drizzle-orm";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getTableConfig, pgTable, PgTable, text, uuid } from "drizzle-orm/pg-core";
import { beforeAll, describe, expect, test, vi } from "vitest";
import { createLocalDb, type Db } from "@/db";
import * as schema from "@/db/schema";
import { applySubscriptionChange, listOpenSubscriptionIds } from "@/features/billing/repo";
import { APP_NAME, legalMissing, TODO } from "@/legal/config";
import { legalStartupError } from "@/legal/startup";
import { USER_DATA } from "./data";
import { cancelSubscriptionsOf } from "./delete";
import { buildExport } from "./export";

const tables = Object.values(schema).filter((value) => is(value, PgTable)) as PgTable[];
const links = (table: PgTable) =>
  getTableConfig(table).foreignKeys.map((key) => ({ to: getTableName(key.reference().foreignTable), onDelete: key.onDelete }));

/**
 * Tables rattachées à un utilisateur, d'après un jeu de tables : celles qu'une clé étrangère relie à `user`,
 * directement ou par une autre table (quel que soit le nom de la colonne).
 */
function attachedToUser(all: PgTable[]): PgTable[] {
  const reached = new Set(["user"]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const table of all) {
      if (!reached.has(getTableName(table)) && links(table).some((link) => reached.has(link.to))) {
        reached.add(getTableName(table));
        grew = true;
      }
    }
  }
  return all.filter((table) => getTableName(table) !== "user" && reached.has(getTableName(table)));
}
/** Clés étrangères qui laisseraient des données derrière un compte supprimé, ou bloqueraient sa suppression. */
const notCascading = (all: PgTable[]) =>
  attachedToUser(all).flatMap((table) =>
    links(table).filter((link) => link.onDelete !== "cascade").map((link) => `${getTableName(table)} → ${link.to}`));

const userTables = attachedToUser(tables);

describe("garde-fous RGPD sur le schéma", () => {
  test("le schéma contient bien des tables rattachées à un utilisateur", () => {
    expect(userTables.map(getTableName)).toEqual(expect.arrayContaining(["session", "account", "invoices", "subscriptions"]));
  });

  test.each(userTables.map((table) => [getTableName(table)] as const))(
    "la table « %s » est déclarée dans le registre des données personnelles",
    (name) => {
      const entry = USER_DATA[name];
      expect(entry, `Ajouter « ${name} » dans src/features/account/data.ts : export, ou exclusion motivée`).toBeDefined();
      if (typeof entry !== "function") expect(entry.excluded.length).toBeGreaterThan(10);
    },
  );

  test("toute table rattachée à un utilisateur est effacée avec lui (clés étrangères en cascade)", () => {
    expect(notCascading(tables)).toEqual([]);
  });

  test("le registre ne cite aucune table inconnue", () => {
    expect(Object.keys(USER_DATA).sort()).toEqual(userTables.map(getTableName).sort());
  });

  test("aucune colonne ne désigne un utilisateur sans clé étrangère (elle échapperait à ces contrôles)", () => {
    const loose = tables.flatMap((table) => {
      const linked = new Set(getTableConfig(table).foreignKeys.flatMap((key) => key.reference().columns.map((column) => column.name)));
      return Object.values(getTableColumns(table))
        .filter((column) => /^(user|owner|author|member|created_by)(_id)?$/.test(column.name) && !linked.has(column.name))
        .map((column) => `${getTableName(table)}.${column.name}`);
    });
    expect(loose).toEqual([]);
  });

  test("le contrôle reconnaît les tables liées par une autre colonne ou par une table parente", () => {
    const notes = pgTable("notes", { id: text("id").primaryKey(), ownerId: text("owner_id").references(() => schema.user.id) });
    const comments = pgTable("comments", {
      id: text("id").primaryKey(),
      projectId: uuid("project_id").references(() => schema.invoices.id, { onDelete: "cascade" }),
    });
    const replies = pgTable("replies", { id: text("id").primaryKey(), commentId: text("comment_id").references(() => comments.id) });
    const all = [...tables, notes, comments, replies];
    expect(attachedToUser(all).map(getTableName)).toEqual(expect.arrayContaining(["notes", "comments", "replies"]));
    expect(notCascading(all)).toEqual(["notes → user", "replies → comments"]);
  });
});

describe("export et résiliation", () => {
  let db: Db;
  const sub = (userId: string, subscriptionId: string, status: string) =>
    applySubscriptionChange(db, {
      eventId: `evt_${subscriptionId}_${status}`, occurredAt: new Date(1_900_000_000_000), userId, customerId: `cus_${userId}`,
      subscriptionId, status, priceId: null, currentPeriodEnd: null, cancelAtPeriodEnd: false,
    });

  beforeAll(async () => {
    db = await createLocalDb();
    await db.insert(schema.user).values([
      { id: "alice", name: "Alice", email: "alice@test.local", termsVersion: "2026-12", termsAcceptedAt: new Date("2026-12-01T10:00:00Z") },
      { id: "bob", name: "Bob", email: "bob@test.local" },
    ]);
    const invoice = { number: "F-1", amount: "100", issuedOn: "2026-11-01", dueOn: "2026-12-01" };
    await db.insert(schema.invoices).values([{ ...invoice, userId: "alice", client: "Client d'Alice" }, { ...invoice, userId: "bob", client: "Garage Robert" }]);
    await db.insert(schema.session).values([
      { id: "s1", userId: "alice", token: "jeton-secret-alice", expiresAt: new Date("2030-01-01"), ipAddress: "10.0.0.1", userAgent: "Navigateur" },
      { id: "s2", userId: "bob", token: "jeton-secret-bob", expiresAt: new Date("2030-01-01") },
    ]);
    await db.insert(schema.account).values({ id: "a1", userId: "alice", accountId: "alice", providerId: "credential", password: "hachage-secret" });
    await sub("alice", "sub_actif", "active");
    await sub("alice", "sub_impayé", "past_due");
    await sub("alice", "sub_fini", "canceled");
    await sub("bob", "sub_bob", "active");
  });

  test("l'export contient les données de l'utilisateur, la preuve d'acceptation, et rien d'autrui", async () => {
    const data = await buildExport(db, "alice", new Date("2026-12-08T12:00:00Z"));
    expect(data).toMatchObject({
      exportedAt: "2026-12-08T12:00:00.000Z",
      account: { name: "Alice", email: "alice@test.local", termsVersion: "2026-12", termsAcceptedAt: new Date("2026-12-01T10:00:00Z") },
    });
    const text = JSON.stringify(data);
    expect(text).toContain("Client d'Alice");
    expect(text).toContain("10.0.0.1");
    expect(text).not.toContain("Robert");
    expect(text).not.toContain("bob@test.local");
    expect(Object.keys(data!.data).sort()).toEqual(["invoices", "session", "subscriptions"]);
    expect(data!.data.subscriptions).toHaveLength(3);
  });

  test("l'export ne contient ni jeton de session ni mot de passe haché", async () => {
    const text = JSON.stringify(await buildExport(db, "alice"));
    expect(text).not.toContain("jeton-secret");
    expect(text).not.toContain("hachage-secret");
  });

  test("l'export donne les identifiants détenus chez le prestataire de paiement, ceux de l'utilisateur seulement", async () => {
    const data = await buildExport(db, "alice");
    expect(data!.account).toMatchObject({ id: "alice", emailVerified: false });
    const text = JSON.stringify(data);
    expect(text).toContain("cus_alice");
    expect(text).toContain("sub_actif");
    expect(text).not.toContain("cus_bob");
    expect(text).not.toContain("sub_bob");
  });

  test("pas d'export pour un utilisateur inconnu", async () => {
    expect(await buildExport(db, "fantôme")).toBeNull();
  });

  test("avant suppression, tous les abonnements non terminés de l'utilisateur sont résiliés, et eux seuls", async () => {
    expect((await listOpenSubscriptionIds(db, "alice")).sort()).toEqual(["sub_actif", "sub_impayé"]);
    const cancelSubscription = vi.fn(async () => {});
    await cancelSubscriptionsOf(db, "alice", { cancelSubscription });
    expect(cancelSubscription.mock.calls.flat().sort()).toEqual(["sub_actif", "sub_impayé"]);
  });

  test("une résiliation qui échoue, ou un paiement non configuré, bloque la suite", async () => {
    await expect(cancelSubscriptionsOf(db, "alice", { cancelSubscription: async () => { throw new Error("panne"); } })).rejects.toThrow("panne");
    await expect(cancelSubscriptionsOf(db, "alice", null)).rejects.toThrow(/non configuré/);
  });

  test("sans abonnement en cours, rien à résilier, même sans paiement configuré", async () => {
    await db.insert(schema.user).values({ id: "carl", name: "Carl", email: "carl@test.local" });
    await expect(cancelSubscriptionsOf(db, "carl", null)).resolves.toBeUndefined();
  });
});

describe("pages légales", () => {
  test("l'identité de l'éditeur et les clauses à faire écrire par un juriste restent à compléter", () => {
    expect(legalMissing()).toEqual(expect.arrayContaining(["editor", "withdrawal", "liability", "governingLaw", "dataTransfers"]));
  });
  test("un produit qui porte encore le nom du socle est signalé", () => {
    expect(legalMissing().includes("appName")).toBe(APP_NAME === "Mon SaaS");
  });
  test("aucun passage « à compléter » n'est écrit en dur dans une page : tout passe par la configuration contrôlée", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? files(join(dir, entry.name)) : /\.tsx?$/.test(entry.name) ? [join(dir, entry.name)] : []);
    const offenders = [...files("src/app"), ...files("src/components"), "src/legal/LegalPage.tsx"]
      .filter((file) => /compl[ée]ter\s*(par|\]|:)/i.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
  test("un champ vide ou marqué à compléter est signalé ; une configuration remplie ne l'est pas", () => {
    expect(legalMissing({ editor: "Ma Société SAS", host: `Hébergeur ${TODO}`, price: "  " })).toEqual(["host", "price"]);
    expect(legalMissing({ editor: "Ma Société SAS" })).toEqual([]);
  });
  test("en production, l'app refuse de démarrer avec des pages légales incomplètes", () => {
    expect(legalStartupError({ NODE_ENV: "production", E2E_MODE: "0" }, ["editor", "host"])).toMatch(/editor, host/);
    expect(legalStartupError({ NODE_ENV: "production", E2E_MODE: "0" }, [])).toBeNull();
    // En développement et pendant les tests de bout en bout, le brouillon est permis.
    expect(legalStartupError({ NODE_ENV: "development", E2E_MODE: "0" }, ["editor"])).toBeNull();
    expect(legalStartupError({ NODE_ENV: "production", E2E_MODE: "1" }, ["editor"])).toBeNull();
  });
});
