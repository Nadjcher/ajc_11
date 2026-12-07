import { describe, expect, test, vi } from "vitest";
import { parseEnv } from "./env";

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
  test("en production, exige une base Postgres et une URL en https", () => {
    const prod = { NODE_ENV: "production", AUTH_SECRET: secret };
    expect(() => parseEnv({ ...prod, APP_URL: "https://exemple.fr" })).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({ ...prod, DATABASE_URL: "postgres://u:p@h/db" })).toThrow(/APP_URL/);
    expect(() => parseEnv({ ...prod, DATABASE_URL: "postgres://u:p@h/db", APP_URL: "http://exemple.fr" })).toThrow(/https/);
    expect(parseEnv({ ...prod, DATABASE_URL: "postgres://u:p@h/db", APP_URL: "https://exemple.fr" }).DATABASE_URL).toBeDefined();
  });
  test("le mode e2e autorise la base embarquée et http://localhost en production", () => {
    expect(parseEnv({ NODE_ENV: "production", AUTH_SECRET: secret, E2E_MODE: "1" }).DATABASE_URL).toBeUndefined();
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
