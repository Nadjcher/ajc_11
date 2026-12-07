import { describe, expect, test, vi } from "vitest";
import { devToolsEnabled, parseEnv } from "./env";

const secret = "x".repeat(32);

describe("parseEnv", () => {
  test("valeurs par défaut en développement", () => {
    expect(parseEnv({ AUTH_SECRET: secret })).toMatchObject({
      NODE_ENV: "development",
      APP_URL: "http://localhost:3000",
      PGLITE_DIR: ".data/pglite",
    });
  });
  test("refuse un secret absent ou trop court, en nommant la variable", () => {
    expect(() => parseEnv({})).toThrow(/AUTH_SECRET/);
    expect(() => parseEnv({ AUTH_SECRET: "court" })).toThrow(/AUTH_SECRET/);
  });
  const prod = {
    NODE_ENV: "production",
    AUTH_SECRET: secret,
    APP_URL: "https://exemple.fr",
    DATABASE_URL: "postgres://u:p@h/db",
    RESEND_API_KEY: "cle",
    MAIL_FROM: "Mon SaaS <bonjour@exemple.fr>",
  };

  test("une configuration de production complète est acceptée", () => {
    expect(parseEnv(prod)).toMatchObject({ NODE_ENV: "production", E2E_MODE: "0" });
  });
  test.each([
    ["DATABASE_URL", { DATABASE_URL: undefined }, /DATABASE_URL/],
    ["APP_URL en http", { APP_URL: "http://exemple.fr" }, /https/],
    ["RESEND_API_KEY", { RESEND_API_KEY: undefined }, /RESEND_API_KEY/],
    ["MAIL_FROM", { MAIL_FROM: undefined }, /MAIL_FROM/],
  ])("en production, refuse l'absence de %s", (_label, missing, message) => {
    expect(() => parseEnv({ ...prod, ...missing })).toThrow(message);
  });
  test("les trois variables Stripe vont ensemble", () => {
    expect(() => parseEnv({ ...prod, STRIPE_SECRET_KEY: "sk" })).toThrow(/STRIPE/);
    expect(() => parseEnv({ ...prod, STRIPE_SECRET_KEY: "sk", STRIPE_WEBHOOK_SECRET: "wh" })).toThrow(/STRIPE/);
    expect(parseEnv({ ...prod, STRIPE_SECRET_KEY: "sk", STRIPE_WEBHOOK_SECRET: "wh", STRIPE_PRICE_ID: "price" }).STRIPE_PRICE_ID).toBe("price");
  });
  test("le mode e2e autorise la base embarquée et http, mais seulement sur localhost", () => {
    const e2e = { NODE_ENV: "production", AUTH_SECRET: secret, E2E_MODE: "1" };
    expect(parseEnv(e2e).DATABASE_URL).toBeUndefined();
    expect(parseEnv({ ...e2e, APP_URL: "http://127.0.0.1:3100" }).E2E_MODE).toBe("1");
    expect(() => parseEnv({ ...prod, E2E_MODE: "1" })).toThrow(/localhost/);
  });
  test("les outils de test ne sont jamais actifs en production réelle", () => {
    expect(devToolsEnabled(parseEnv(prod))).toBe(false);
    expect(devToolsEnabled(parseEnv({ AUTH_SECRET: secret }))).toBe(true);
    expect(devToolsEnabled(parseEnv({ NODE_ENV: "production", AUTH_SECRET: secret, E2E_MODE: "1" }))).toBe(true);
    // Déploiement lancé par erreur sans NODE_ENV=production : toujours pas d'outils de test.
    expect(devToolsEnabled(parseEnv({ NODE_ENV: "development", AUTH_SECRET: secret, APP_URL: "https://exemple.fr" }))).toBe(false);
  });
  test("le mode e2e ne dispense pas des contrôles Stripe et e-mail", () => {
    const e2e = { NODE_ENV: "production", AUTH_SECRET: secret, E2E_MODE: "1" };
    expect(() => parseEnv({ ...e2e, STRIPE_SECRET_KEY: "sk" })).toThrow(/STRIPE/);
    expect(() => parseEnv({ ...e2e, RESEND_API_KEY: "cle" })).toThrow(/MAIL_FROM/);
  });
  test("liste les proxys de confiance", () => {
    expect(parseEnv({ AUTH_SECRET: secret }).TRUSTED_PROXIES).toEqual([]);
    expect(parseEnv({ AUTH_SECRET: secret, TRUSTED_PROXIES: " 10.0.0.0/8, 192.168.1.1 ," }).TRUSTED_PROXIES).toEqual(["10.0.0.0/8", "192.168.1.1"]);
  });
  test("refuse une URL invalide", () => {
    expect(() => parseEnv({ AUTH_SECRET: secret, APP_URL: "pas-une-url" })).toThrow(/APP_URL/);
  });
});

describe("env", () => {
  test("lit process.env une seule fois", async () => {
    vi.resetModules();
    vi.stubEnv("AUTH_SECRET", secret);
    vi.stubEnv("APP_URL", "https://exemple.fr");
    const { env } = await import("./env");
    expect(env().APP_URL).toBe("https://exemple.fr");

    vi.stubEnv("APP_URL", "https://autre.fr");
    expect(env().APP_URL).toBe("https://exemple.fr");
    vi.unstubAllEnvs();
  });
});
