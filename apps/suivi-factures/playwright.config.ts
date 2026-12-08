import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const port = Number(process.env.PORT ?? 3100);

// Par défaut : base embarquée neuve à chaque exécution. Avec E2E_DATABASE_URL : un vrai Postgres, déjà migré.
const database: Record<string, string> = process.env.E2E_DATABASE_URL
  ? { DATABASE_URL: process.env.E2E_DATABASE_URL, E2E_MODE: "1" }
  : { PGLITE_DIR: mkdtempSync(path.join(tmpdir(), "e2e-db-")), E2E_MODE: "1" };

export default defineConfig({
  testDir: "e2e",
  forbidOnly: true,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "off",
    launchOptions: {
      // Laisser vide en local ; pointer vers un Chromium existant sinon.
      executablePath: process.env.PW_CHROMIUM_PATH || undefined,
    },
  },
  webServer: {
    command: `npm run start -- -p ${port}`,
    port,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      APP_URL: `http://localhost:${port}`,
      AUTH_SECRET: "secret-de-test-uniquement-0123456789abcdef",
      ...database,
    },
  },
});
