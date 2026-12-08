import Stripe from "stripe";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import type { Db } from "@/db";

// La route réelle, avec le vrai adaptateur Stripe (vérification de signature comprise), sur une base en mémoire.
let db: Db;
vi.mock("@/db", async (original) => {
  const actual = await original<typeof import("@/db")>();
  return { ...actual, getDb: async () => db };
});

// Seul appel sortant de la route : la résiliation. Tout le reste de l'adaptateur Stripe est le vrai.
const cancelSubscription = vi.fn<(subscriptionId: string) => Promise<void>>(async () => {});
vi.mock("@/lib/billing/stripe", async (original) => {
  const actual = await original<typeof import("@/lib/billing/stripe")>();
  return { ...actual, stripeBilling: (config: Parameters<typeof actual.stripeBilling>[0]) => ({ ...actual.stripeBilling(config), cancelSubscription }) };
});

const SECRET = "whsec_route_test";
const keys = { STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_PRICE_ID: "price_pro" };
const prod = {
  NODE_ENV: "production",
  APP_URL: "https://exemple.fr",
  DATABASE_URL: "postgres://u:p@h/db",
  RESEND_API_KEY: "cle",
  MAIL_FROM: "Mon SaaS <bonjour@exemple.fr>",
};

async function route(values: Record<string, string>) {
  vi.resetModules();
  vi.stubEnv("AUTH_SECRET", "x".repeat(40));
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  return (await import("./route")).POST;
}

let n = 0;
function notification(overrides: { status?: string; price?: string; userId?: string; sign?: string | null } = {}) {
  const payload = JSON.stringify({
    id: `evt_route_${++n}`,
    type: "customer.subscription.created",
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: `sub_route_${n}`,
        customer: "cus_route",
        status: overrides.status ?? "active",
        metadata: { userId: overrides.userId ?? "zoe" },
        items: { data: [{ current_period_end: 1_900_000_000, price: { id: overrides.price ?? "price_pro" } }] },
      },
    },
  });
  const signature =
    overrides.sign === null ? null : new Stripe("sk_x").webhooks.generateTestHeaderString({ payload, secret: overrides.sign ?? SECRET });
  return new Request("https://exemple.fr/api/billing/webhook", {
    method: "POST",
    headers: signature ? { "stripe-signature": signature } : {},
    body: payload,
  });
}

const plan = async () => {
  const { getSubscription, isPro } = await import("@/features/billing/repo");
  return isPro(await getSubscription(db, "zoe"));
};

beforeAll(async () => {
  const { createLocalDb } = await vi.importActual<typeof import("@/db")>("@/db");
  const { user } = await import("@/db/schema");
  db = await createLocalDb();
  await db.insert(user).values({ id: "zoe", name: "Zoé", email: "zoe@test.local" });
});
afterEach(() => {
  vi.unstubAllEnvs();
  cancelSubscription.mockClear();
});

describe("route des notifications de paiement", () => {
  test("en production sans Stripe : introuvable, même avec le secret du simulateur", async () => {
    const POST = await route(prod);
    expect((await POST(notification({ sign: "whsec_simulation_locale" }))).status).toBe(404);
    expect(await plan()).toBe(false);
  });

  test("signature absente ou faite avec un autre secret : refusée, rien ne change", async () => {
    const POST = await route({ ...prod, ...keys });
    expect((await POST(notification({ sign: null }))).status).toBe(400);
    expect((await POST(notification({ sign: "whsec_simulation_locale" }))).status).toBe(400);
    expect(await plan()).toBe(false);
  });

  test("un abonnement à un autre tarif du même compte Stripe est ignoré", async () => {
    const POST = await route({ ...prod, ...keys });
    const response = await POST(notification({ price: "price_autre_produit" }));
    expect(await response.json()).toEqual({ received: true, result: "autre tarif" });
    expect(await plan()).toBe(false);
  });

  test("événement d'abonnement illisible : 500, pour que le fournisseur réessaie", async () => {
    const POST = await route({ ...prod, ...keys });
    const payload = JSON.stringify({ id: "evt_illisible", type: "customer.subscription.updated", created: 1, data: { object: {} } });
    const signature = new Stripe("sk_x").webhooks.generateTestHeaderString({ payload, secret: SECRET });
    const response = await POST(new Request("https://exemple.fr/x", { method: "POST", headers: { "stripe-signature": signature }, body: payload }));
    expect(response.status).toBe(500);
  });

  test("notification valide : le plan Pro est accordé, et la rejouer ne change rien", async () => {
    const POST = await route({ ...prod, ...keys });
    const request = notification();
    const replay = request.clone();
    expect(await (await POST(request)).json()).toEqual({ received: true, result: "appliqué" });
    expect(await plan()).toBe(true);
    expect(await (await POST(replay)).json()).toEqual({ received: true, result: "déjà traité" });
  });

  test("paiement abouti pour un compte supprimé entre-temps : l'abonnement est résilié chez le fournisseur", async () => {
    const POST = await route({ ...prod, ...keys });
    const response = await POST(notification({ userId: "compte-supprimé" }));
    expect(await response.json()).toEqual({ received: true, result: "utilisateur inconnu" });
    expect(cancelSubscription).toHaveBeenCalledExactlyOnceWith(`sub_route_${n}`);
  });

  test("si cette résiliation échoue : 500, et la notification rejouée résilie bien", async () => {
    const POST = await route({ ...prod, ...keys });
    const request = notification({ userId: "compte-supprimé" });
    const replay = request.clone();
    cancelSubscription.mockRejectedValueOnce(new Error("Stripe injoignable"));
    expect((await POST(request)).status).toBe(500);
    expect((await POST(replay)).status).toBe(200);
    expect(cancelSubscription).toHaveBeenCalledTimes(2);
  });

  test("abonnement déjà terminé d'un compte supprimé, ou abonnement d'un compte existant : rien à résilier", async () => {
    const POST = await route({ ...prod, ...keys });
    await POST(notification({ userId: "compte-supprimé", status: "canceled" }));
    await POST(notification());
    expect(cancelSubscription).not.toHaveBeenCalled();
  });
});
