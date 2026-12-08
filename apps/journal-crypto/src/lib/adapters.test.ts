import { afterEach, describe, expect, test, vi } from "vitest";

const secret = "x".repeat(40);
const prod = {
  NODE_ENV: "production",
  AUTH_SECRET: secret,
  APP_URL: "https://exemple.fr",
  DATABASE_URL: "postgres://u:p@h/db",
  RESEND_API_KEY: "cle",
  MAIL_FROM: "Mon SaaS <bonjour@exemple.fr>",
};

/** Charge les modules avec un environnement donné, comme au démarrage du serveur. */
async function withEnv(values: Record<string, string>) {
  vi.resetModules();
  for (const name of ["NODE_ENV", "APP_URL", "DATABASE_URL", "RESEND_API_KEY", "MAIL_FROM", "E2E_MODE", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_ID"]) {
    vi.stubEnv(name, values[name] ?? "");
  }
  // Une variable vide est une variable absente.
  for (const [name, value] of Object.entries(process.env)) if (value === "") delete process.env[name];
  vi.stubEnv("AUTH_SECRET", secret);
  return { billing: await import("./billing"), mail: await import("./mail"), outbox: await import("./mail/outbox") };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("choix du fournisseur de paiement", () => {
  test("en développement sans clé : paiement simulé", async () => {
    const { billing } = await withEnv({ NODE_ENV: "development" });
    expect(billing.getBilling()?.simulated).toBe(true);
  });

  test("en production sans clé : paiement désactivé, jamais simulé", async () => {
    const { billing } = await withEnv(prod);
    expect(billing.getBilling()).toBeNull();
  });

  test("hors de localhost sans NODE_ENV=production : pas de paiement simulé non plus", async () => {
    const { billing } = await withEnv({ NODE_ENV: "development", APP_URL: "https://exemple.fr" });
    expect(billing.getBilling()).toBeNull();
  });

  test("avec les clés Stripe : le vrai fournisseur, même en développement", async () => {
    const keys = { STRIPE_SECRET_KEY: "sk_x", STRIPE_WEBHOOK_SECRET: "whsec_x", STRIPE_PRICE_ID: "price_x" };
    expect((await withEnv({ ...prod, ...keys })).billing.getBilling()?.simulated).toBe(false);
    expect((await withEnv({ NODE_ENV: "development", ...keys })).billing.getBilling()?.simulated).toBe(false);
  });
});

describe("choix du fournisseur d'e-mails", () => {
  test("sans clé : les e-mails restent dans la boîte de test", async () => {
    const { mail, outbox } = await withEnv({ NODE_ENV: "development" });
    outbox.clearOutbox();
    await mail.getMailer().send({ to: "a@test.local", subject: "s", text: "t" });
    expect(outbox.readOutbox("a@test.local")).toHaveLength(1);
  });

  test("avec une clé : envoi réel, rien dans la boîte de test", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { mail, outbox } = await withEnv(prod);
    outbox.clearOutbox();
    await mail.getMailer().send({ to: "a@test.local", subject: "s", text: "t" });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(outbox.readOutbox("a@test.local")).toHaveLength(0);
  });
});

describe("paiement simulé", () => {
  test("envoie une notification que la vérification de signature accepte", async () => {
    const { fakeBilling, sendFakeSubscriptionEvent } = await import("./billing/fake");
    const received: { url: string; body: string; signature: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      received.push({ url, body: init.body as string, signature: (init.headers as Record<string, string>)["stripe-signature"] });
      return new Response("{}", { status: 200 });
    });

    await sendFakeSubscriptionEvent("http://localhost:3000", "customer.subscription.created", "alice");
    expect(received[0].url).toBe("http://localhost:3000/api/billing/webhook");
    const event = fakeBilling("http://localhost:3000").verifyWebhook(received[0].body, received[0].signature);
    expect(event).toMatchObject({ type: "customer.subscription.created", data: { object: { status: "active", metadata: { userId: "alice" } } } });

    await sendFakeSubscriptionEvent("http://localhost:3000", "customer.subscription.deleted", "alice");
    expect(JSON.parse(received[1].body)).toMatchObject({ data: { object: { status: "canceled" } } });
    expect(JSON.parse(received[1].body).id).not.toBe(JSON.parse(received[0].body).id);
  });

  test("un refus de l'app lève une erreur", async () => {
    const { sendFakeSubscriptionEvent } = await import("./billing/fake");
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 400 }));
    await expect(sendFakeSubscriptionEvent("http://localhost:3000", "customer.subscription.created", "a")).rejects.toThrow(/400/);
  });

  test("les adresses simulées restent dans l'app", async () => {
    const { fakeBilling } = await import("./billing/fake");
    const billing = fakeBilling("http://localhost:3000");
    expect(await billing.createCheckout({ userId: "a", email: "a@test.local" })).toBe("http://localhost:3000/dev/paiement?mode=paiement");
    expect(await billing.createPortal("cus")).toBe("http://localhost:3000/dev/paiement?mode=portail");
  });
});
