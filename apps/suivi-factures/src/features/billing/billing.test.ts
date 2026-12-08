import Stripe from "stripe";
import { beforeAll, describe, expect, test, vi } from "vitest";
import { createLocalDb, type Db } from "@/db";
import { user } from "@/db/schema";
import { fakeBilling } from "@/lib/billing/fake";
import { stripeBilling, verifyStripeSignature, type StripeClient } from "@/lib/billing/stripe";
import { parseSubscriptionEvent, type SubscriptionChange } from "./events";
import { applySubscriptionChange, getSubscription, isPro } from "./repo";

let db: Db;
beforeAll(async () => {
  db = await createLocalDb();
  await db.insert(user).values(
    ["alice", "bob", "carl", "dina", "emma", "fred", "gina", "hugo"].map((id) => ({ id, name: id, email: `${id}@test.local` })),
  );
});

const T0 = 1_900_000_000;
let n = 0;
function change(overrides: Partial<SubscriptionChange> = {}): SubscriptionChange {
  return {
    eventId: `evt_${++n}`,
    occurredAt: new Date(T0 * 1000),
    userId: "alice",
    customerId: "cus_alice",
    subscriptionId: "sub_1",
    status: "active",
    priceId: "price_pro",
    currentPeriodEnd: new Date((T0 + 2_592_000) * 1000),
    cancelAtPeriodEnd: false,
    ...overrides,
  };
}

function stripeEvent(type: string, object: Record<string, unknown>, created = T0) {
  return { id: `evt_${++n}`, type, created, data: { object } };
}
const subscription = {
  id: "sub_1",
  customer: "cus_1",
  status: "active",
  cancel_at_period_end: false,
  metadata: { userId: "alice" },
  items: { data: [{ current_period_end: T0 + 100, price: { id: "price_pro" } }] },
};

describe("lecture des événements Stripe", () => {
  test("abonnement créé, fin de période sur la ligne (API récente)", () => {
    expect(parseSubscriptionEvent(stripeEvent("customer.subscription.created", subscription))).toMatchObject({
      userId: "alice",
      customerId: "cus_1",
      subscriptionId: "sub_1",
      status: "active",
      priceId: "price_pro",
      currentPeriodEnd: new Date((T0 + 100) * 1000),
      occurredAt: new Date(T0 * 1000),
    });
  });

  test("fin de période sur l'abonnement (API ancienne) et client développé", () => {
    const old = { ...subscription, customer: { id: "cus_2" }, current_period_end: T0 + 50, items: { data: [{ price: { id: "price_pro" } }] } };
    expect(parseSubscriptionEvent(stripeEvent("customer.subscription.updated", old))).toMatchObject({
      customerId: "cus_2",
      currentPeriodEnd: new Date((T0 + 50) * 1000),
    });
  });

  test("une suppression donne le statut résilié, quel que soit le statut annoncé", () => {
    expect(parseSubscriptionEvent(stripeEvent("customer.subscription.deleted", subscription))).toMatchObject({ status: "canceled" });
  });

  test("ignore les autres types et les abonnements sans utilisateur", () => {
    expect(parseSubscriptionEvent(stripeEvent("invoice.paid", {}))).toEqual({ ignored: "type non suivi" });
    expect(parseSubscriptionEvent(stripeEvent("customer.subscription.created", { ...subscription, metadata: {} }))).toEqual({
      ignored: "abonnement sans utilisateur",
    });
    expect(parseSubscriptionEvent(null)).toEqual({ ignored: "type non suivi" });
  });

  test("un événement d'abonnement illisible lève une erreur", () => {
    expect(() => parseSubscriptionEvent(stripeEvent("customer.subscription.updated", { id: "sub_1" }))).toThrow();
  });
});

describe("application des changements", () => {
  test("un abonnement actif donne le plan Pro à son utilisateur, et à lui seul", async () => {
    expect(isPro(await getSubscription(db, "alice"))).toBe(false);
    expect(await applySubscriptionChange(db, change())).toBe("appliqué");
    expect(isPro(await getSubscription(db, "alice"))).toBe(true);
    expect(await getSubscription(db, "bob")).toBeNull();
  });

  test("le même événement livré deux fois n'est appliqué qu'une fois", async () => {
    const event = change({ userId: "bob", customerId: "cus_bob", subscriptionId: "sub_bob" });
    expect(await applySubscriptionChange(db, event)).toBe("appliqué");
    expect(await applySubscriptionChange(db, event)).toBe("déjà traité");
  });

  test("un événement plus ancien, arrivé en retard, n'écrase pas l'état récent", async () => {
    const base = { userId: "carl", customerId: "cus_carl", subscriptionId: "sub_carl" };
    await applySubscriptionChange(db, change({ ...base, status: "canceled", occurredAt: new Date((T0 + 60) * 1000) }));
    expect(await applySubscriptionChange(db, change({ ...base, status: "active", occurredAt: new Date(T0 * 1000) }))).toBe("périmé");
    expect(isPro(await getSubscription(db, "carl"))).toBe(false);
  });

  test("la résiliation retire le plan Pro ; un retard de paiement le maintient", async () => {
    const base = { userId: "dina", customerId: "cus_dina", subscriptionId: "sub_dina" };
    await applySubscriptionChange(db, change(base));
    await applySubscriptionChange(db, change({ ...base, status: "past_due", occurredAt: new Date((T0 + 10) * 1000) }));
    expect(isPro(await getSubscription(db, "dina"))).toBe(true);
    await applySubscriptionChange(db, change({ ...base, status: "canceled", occurredAt: new Date((T0 + 20) * 1000) }));
    expect(isPro(await getSubscription(db, "dina"))).toBe(false);
  });

  test("la fin tardive d'un ancien abonnement ne coupe pas le nouveau", async () => {
    const base = { userId: "dina", customerId: "cus_dina" };
    await applySubscriptionChange(db, change({ ...base, subscriptionId: "sub_nouveau", occurredAt: new Date((T0 + 30) * 1000) }));
    const late = change({ ...base, subscriptionId: "sub_dina", status: "canceled", occurredAt: new Date((T0 + 40) * 1000) });
    await applySubscriptionChange(db, late);
    expect(isPro(await getSubscription(db, "dina"))).toBe(true);
  });

  test.each(["incomplete_expired", "unpaid", "paused", "incomplete", "canceled"])(
    "un autre abonnement qui passe à « %s » ne retire pas le plan payé",
    async (status) => {
      const base = { userId: "emma", customerId: "cus_emma" };
      // Premier essai de paiement abandonné, second réussi.
      await applySubscriptionChange(db, change({ ...base, subscriptionId: `sub_raté_${status}`, status: "incomplete" }));
      await applySubscriptionChange(db, change({ ...base, subscriptionId: "sub_payé", occurredAt: new Date((T0 + 60) * 1000) }));
      // Le lendemain, le fournisseur clôt le premier essai.
      const closing = change({ ...base, subscriptionId: `sub_raté_${status}`, status, occurredAt: new Date((T0 + 86_400) * 1000) });
      await applySubscriptionChange(db, closing);
      expect(await getSubscription(db, "emma")).toMatchObject({ subscriptionId: "sub_payé", status: "active" });
    },
  );

  test("deux événements de la même seconde, arrivés dans le désordre : le paiement l'emporte sur « en attente »", async () => {
    const base = { userId: "fred", customerId: "cus_fred", subscriptionId: "sub_fred" };
    expect(await applySubscriptionChange(db, change({ ...base, status: "active" }))).toBe("appliqué");
    expect(await applySubscriptionChange(db, change({ ...base, status: "incomplete" }))).toBe("périmé");
    expect(isPro(await getSubscription(db, "fred"))).toBe(true);
    // Dans la même seconde, une résiliation l'emporte en revanche sur « actif ».
    expect(await applySubscriptionChange(db, change({ ...base, status: "canceled" }))).toBe("appliqué");
    expect(isPro(await getSubscription(db, "fred"))).toBe(false);
  });

  test("un abonnement terminé ne revient pas, un nouvel abonnement redonne le plan", async () => {
    const base = { userId: "gina", customerId: "cus_gina" };
    await applySubscriptionChange(db, change({ ...base, subscriptionId: "sub_g1", status: "canceled" }));
    const revival = change({ ...base, subscriptionId: "sub_g1", status: "active", occurredAt: new Date((T0 + 60) * 1000) });
    expect(await applySubscriptionChange(db, revival)).toBe("périmé");
    expect(isPro(await getSubscription(db, "gina"))).toBe(false);
    await applySubscriptionChange(db, change({ ...base, subscriptionId: "sub_g2", occurredAt: new Date((T0 + 120) * 1000) }));
    expect(await getSubscription(db, "gina")).toMatchObject({ subscriptionId: "sub_g2", status: "active" });
  });

  test.each(["incomplete", "incomplete_expired", "unpaid", "paused"])("le statut « %s » ne donne pas le plan Pro", async (status) => {
    await applySubscriptionChange(db, change({ userId: "hugo", customerId: "cus_hugo", subscriptionId: `sub_hugo_${status}`, status }));
    expect(isPro(await getSubscription(db, "hugo"))).toBe(false);
  });

  test("un abonnement ne peut pas être réattribué à un autre utilisateur", async () => {
    expect(await applySubscriptionChange(db, change({ userId: "hugo", subscriptionId: "sub_1", occurredAt: new Date((T0 + 999) * 1000) }))).toBe("périmé");
    expect(isPro(await getSubscription(db, "hugo"))).toBe(false);
    expect(isPro(await getSubscription(db, "alice"))).toBe(true);
  });

  test("un utilisateur inconnu ne crée rien", async () => {
    expect(await applySubscriptionChange(db, change({ userId: "fantôme" }))).toBe("utilisateur inconnu");
    expect(await getSubscription(db, "fantôme")).toBeNull();
  });

  test("un événement pour un utilisateur inconnu n'est pas marqué comme traité : il peut être rejoué", async () => {
    const event = change({ userId: "fantôme", eventId: "evt_orphelin" });
    expect(await applySubscriptionChange(db, event)).toBe("utilisateur inconnu");
    expect(await applySubscriptionChange(db, event)).toBe("utilisateur inconnu");
  });
});

describe("signature des notifications", () => {
  const secret = "whsec_test_secret";
  const payload = JSON.stringify(stripeEvent("customer.subscription.created", subscription));
  const sign = (body: string, key = secret, timestamp?: number) =>
    new Stripe("sk_x").webhooks.generateTestHeaderString({ payload: body, secret: key, timestamp });

  test("une notification correctement signée est acceptée", () => {
    expect(verifyStripeSignature(payload, sign(payload), secret)).toMatchObject({ type: "customer.subscription.created" });
  });

  test.each([
    ["corps modifié après signature", payload.replace("alice", "bob"), sign(payload)],
    ["signée avec un autre secret", payload, sign(payload, "whsec_autre")],
    ["signature trop ancienne (rejeu)", payload, sign(payload, secret, Math.floor(Date.now() / 1000) - 3600)],
    ["signature absente", payload, null],
    ["signature fantaisiste", payload, "t=1,v1=abc"],
  ])("refuse : %s", (_label, body, signature) => {
    expect(() => verifyStripeSignature(body, signature, secret)).toThrow();
  });

  test("le paiement simulé vérifie lui aussi la signature", () => {
    const billing = fakeBilling("http://localhost:3000");
    expect(billing.simulated).toBe(true);
    expect(() => billing.verifyWebhook(payload, sign(payload))).toThrow();
    expect(() => billing.verifyWebhook(payload, null)).toThrow();
  });
});

describe("adaptateur Stripe", () => {
  const config = { secretKey: "sk_x", webhookSecret: "whsec_x", priceId: "price_pro", appUrl: "https://exemple.fr" };
  function client() {
    return {
      checkout: { sessions: { create: vi.fn(async () => ({ url: "https://checkout.stripe.com/c/abc" as string | null })) } },
      billingPortal: { sessions: { create: vi.fn(async () => ({ url: "https://billing.stripe.com/p/abc" })) } },
      subscriptions: { cancel: vi.fn(async (): Promise<unknown> => ({})), retrieve: vi.fn(async () => ({ status: "active" })) },
    } satisfies StripeClient;
  }

  test("la session de paiement rattache l'abonnement à l'utilisateur", async () => {
    const stripe = client();
    const url = await stripeBilling(config, stripe).createCheckout({ userId: "alice", email: "alice@test.local" });
    expect(url).toBe("https://checkout.stripe.com/c/abc");
    expect(stripe.checkout.sessions.create).toHaveBeenCalledWith({
      mode: "subscription",
      line_items: [{ price: "price_pro", quantity: 1 }],
      success_url: "https://exemple.fr/app/abonnement?paiement=ok",
      cancel_url: "https://exemple.fr/app/abonnement",
      client_reference_id: "alice",
      customer_email: "alice@test.local",
      subscription_data: { metadata: { userId: "alice" } },
    });
  });

  test("un client Stripe existant est réutilisé", async () => {
    const stripe = client();
    await stripeBilling(config, stripe).createCheckout({ userId: "alice", email: "alice@test.local", customerId: "cus_1" });
    const params = stripe.checkout.sessions.create.mock.calls[0] as unknown as [Record<string, unknown>];
    expect(params[0].customer).toBe("cus_1");
    expect(params[0]).not.toHaveProperty("customer_email");
  });

  test("sans adresse de paiement renvoyée, une erreur est levée", async () => {
    const stripe = client();
    stripe.checkout.sessions.create.mockResolvedValueOnce({ url: null });
    await expect(stripeBilling(config, stripe).createCheckout({ userId: "a", email: "a@test.local" })).rejects.toThrow();
  });

  test("le portail revient vers la page d'abonnement", async () => {
    const stripe = client();
    expect(await stripeBilling(config, stripe).createPortal("cus_1")).toBe("https://billing.stripe.com/p/abc");
    expect(stripe.billingPortal.sessions.create).toHaveBeenCalledWith({ customer: "cus_1", return_url: "https://exemple.fr/app/abonnement" });
  });

  test("la résiliation appelle Stripe ; un abonnement déjà disparu n'est pas une erreur, une panne en est une", async () => {
    const stripe = client();
    await stripeBilling(config, stripe).cancelSubscription("sub_1");
    expect(stripe.subscriptions.cancel).toHaveBeenCalledWith("sub_1");

    stripe.subscriptions.cancel.mockRejectedValueOnce(Object.assign(new Error("No such subscription"), { code: "resource_missing" }));
    await expect(stripeBilling(config, stripe).cancelSubscription("sub_1")).resolves.toBeUndefined();

    // Refus de Stripe parce que l'abonnement est déjà résilié : le but est atteint.
    stripe.subscriptions.cancel.mockRejectedValueOnce(new Error("déjà résilié"));
    stripe.subscriptions.retrieve.mockResolvedValueOnce({ status: "canceled" });
    await expect(stripeBilling(config, stripe).cancelSubscription("sub_1")).resolves.toBeUndefined();

    // Panne : l'abonnement est toujours actif, ou on ne sait pas — l'erreur remonte.
    stripe.subscriptions.cancel.mockRejectedValueOnce(new Error("Stripe est injoignable"));
    await expect(stripeBilling(config, stripe).cancelSubscription("sub_1")).rejects.toThrow("injoignable");
    stripe.subscriptions.cancel.mockRejectedValueOnce(new Error("Stripe est injoignable"));
    stripe.subscriptions.retrieve.mockRejectedValueOnce(new Error("toujours injoignable"));
    await expect(stripeBilling(config, stripe).cancelSubscription("sub_1")).rejects.toThrow("Stripe est injoignable");
  });
});
