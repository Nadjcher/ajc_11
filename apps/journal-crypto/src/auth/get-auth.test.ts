import { eq } from "drizzle-orm";
import { beforeAll, expect, test, vi } from "vitest";
import type { Db } from "@/db";

// Le branchement réel de `getAuth()` : supprimer son compte résilie d'abord ses abonnements chez le fournisseur.
let db: Db;
vi.mock("@/db", async (original) => ({ ...(await original<typeof import("@/db")>()), getDb: async () => db }));
vi.mock("next/server", () => ({ after: (work: () => Promise<void>) => void work() }));
const cancelSubscription = vi.fn<(subscriptionId: string) => Promise<void>>(async () => {});
vi.mock("@/lib/billing", () => ({ getBilling: () => ({ cancelSubscription }) }));

const ORIGIN = "http://localhost:3000";
const PASSWORD = "mot-de-passe-solide-42";

beforeAll(async () => {
  vi.stubEnv("AUTH_SECRET", "x".repeat(40));
  vi.stubEnv("APP_URL", ORIGIN);
  db = await (await vi.importActual<typeof import("@/db")>("@/db")).createLocalDb();
});

test("la suppression d'un compte abonné résilie ses abonnements en cours, puis efface leur trace locale", async () => {
  const { getAuth } = await import("./auth");
  const { user } = await import("@/db/schema");
  const { subscriptions } = await import("@/features/billing/table");
  const { applySubscriptionChange } = await import("@/features/billing/repo");
  const { TERMS_VERSION } = await import("@/legal/config");
  const auth = await getAuth();
  const post = (path: string, body: unknown, cookie = "") =>
    auth.handler(new Request(`${ORIGIN}/api/auth${path}`, {
      method: "POST", headers: { "content-type": "application/json", origin: ORIGIN, cookie }, body: JSON.stringify(body),
    }));

  const email = "abonne@test.local";
  expect((await post("/sign-up/email", { name: "Abonné", email, password: PASSWORD, acceptedTerms: TERMS_VERSION })).status).toBe(200);
  await db.update(user).set({ emailVerified: true }).where(eq(user.email, email));
  const signIn = await post("/sign-in/email", { email, password: PASSWORD });
  const cookie = signIn.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const [{ id }] = await db.select().from(user).where(eq(user.email, email));
  const sub = (subscriptionId: string, status: string) =>
    applySubscriptionChange(db, {
      eventId: `evt_${subscriptionId}`, occurredAt: new Date(), userId: id, customerId: "cus_1",
      subscriptionId, status, priceId: null, currentPeriodEnd: null, cancelAtPeriodEnd: false,
    });
  await sub("sub_en_cours", "active");
  await sub("sub_ancien", "canceled");

  // Fournisseur en panne : rien n'est supprimé.
  cancelSubscription.mockRejectedValueOnce(new Error("panne"));
  expect((await post("/delete-user", { password: PASSWORD }, cookie)).status).toBe(500);
  expect(await db.select().from(user).where(eq(user.id, id))).toHaveLength(1);
  expect(await db.select().from(subscriptions).where(eq(subscriptions.userId, id))).toHaveLength(2);

  cancelSubscription.mockClear();
  expect((await post("/delete-user", { password: PASSWORD }, cookie)).status).toBe(200);
  expect(cancelSubscription.mock.calls).toEqual([["sub_en_cours"]]);
  expect(await db.select().from(user).where(eq(user.id, id))).toHaveLength(0);
  expect(await db.select().from(subscriptions).where(eq(subscriptions.userId, id))).toHaveLength(0);
});
