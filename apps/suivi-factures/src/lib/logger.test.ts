import { afterEach, expect, test, vi } from "vitest";
import { logger } from "./logger";

afterEach(() => vi.restoreAllMocks());

test.each(["info", "warn", "error"] as const)("%s écrit une ligne JSON datée", (level) => {
  const spy = vi.spyOn(console, level).mockImplementation(() => {});
  logger[level]("paiement", { montant: 12 });

  expect(spy).toHaveBeenCalledOnce();
  const entry = JSON.parse(spy.mock.calls[0][0] as string);
  expect(entry).toMatchObject({ level, event: "paiement", montant: 12 });
  expect(Number.isNaN(Date.parse(entry.time))).toBe(false);
});

test("une erreur est sérialisée avec son message et sa pile", () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  logger.error("échec", { error: new TypeError("boum") });

  const entry = JSON.parse(spy.mock.calls[0][0] as string);
  expect(entry.error).toMatchObject({ name: "TypeError", message: "boum" });
  expect(entry.error.stack).toContain("boum");
});

test("fonctionne sans données", () => {
  const spy = vi.spyOn(console, "info").mockImplementation(() => {});
  logger.info("démarrage");
  expect(JSON.parse(spy.mock.calls[0][0] as string)).toMatchObject({ event: "démarrage" });
});
