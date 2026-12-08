import { beforeAll, describe, expect, test } from "vitest";
import { createLocalDb, type Db } from "@/db";
import { user } from "@/db/schema";
import { formatDay, formatDecimal, formatRatio, formatResult, resultSign } from "./format";
import { latestDay, tradeInput, type TradeInput } from "./input";
import { createTrade, deleteTrade, getSummary, getTrade, listTrades, updateTrade, type Trade } from "./repo";

let db: Db;
let n = 0;
/** Un utilisateur neuf par test : les bilans ne se mélangent pas. */
async function newUser(): Promise<string> {
  const id = `u${++n}`;
  await db.insert(user).values({ id, name: id, email: `${id}@test.local` });
  return id;
}
beforeAll(async () => {
  db = await createLocalDb();
});

function trade(overrides: Partial<TradeInput> = {}): TradeInput {
  return { pair: "BTC/USDT", side: "achat", entryPrice: "100", exitPrice: "110", quantity: "2", fees: "0", tradedOn: "2026-01-15", reason: "", mistake: "aucune", ...overrides };
}
/** Un achat d'une unité entré à 100 dont le résultat vaut `result`. */
const worth = (result: number, overrides: Partial<TradeInput> = {}) => trade({ quantity: "1", exitPrice: String(100 + result), ...overrides });
const add = async (userId: string, input: TradeInput) => (await createTrade(db, userId, input)) as Trade;

describe("calcul du résultat", () => {
  test("achat : (sortie − entrée) × quantité", async () => {
    const u = await newUser();
    expect((await add(u, trade())).result).toBe("20.00");
    expect((await add(u, trade({ exitPrice: "90" }))).result).toBe("-20.00");
  });

  test("vente : (entrée − sortie) × quantité", async () => {
    const u = await newUser();
    expect((await add(u, trade({ side: "vente" }))).result).toBe("-20.00");
    expect((await add(u, trade({ side: "vente", exitPrice: "90" }))).result).toBe("20.00");
  });

  test("décimal exact : pas d'erreur de nombres flottants", async () => {
    const u = await newUser();
    // En flottants, 0.1 + 0.2 vaut 0.30000000000000004 et 1.15 × 100 vaut 114.99999999999999.
    await add(u, trade({ entryPrice: "1", exitPrice: "1.1", quantity: "1" }));
    await add(u, trade({ entryPrice: "1", exitPrice: "1.2", quantity: "1" }));
    expect((await getSummary(db, u)).total).toBe("0.30");
    expect((await add(u, trade({ entryPrice: "1", exitPrice: "2.15", quantity: "100" }))).result).toBe("115.00");
  });

  test("très petits prix et grandes quantités", async () => {
    const u = await newUser();
    const shib = await add(u, trade({ pair: "SHIB/USDT", entryPrice: "0.00001200", exitPrice: "0.00001500", quantity: "50000000" }));
    expect(shib.result).toBe("150.00");
    expect(shib.entryPrice).toBe("0.00001200");
  });

  test("un trade à l'équilibre vaut zéro", async () => {
    const u = await newUser();
    expect((await add(u, trade({ exitPrice: "100" }))).result).toBe("0.00");
  });
});

describe("frais", () => {
  test("les frais sont déduits du résultat, pour une position longue comme pour une courte", async () => {
    const u = await newUser();
    // +2,00 brut, 2,40 de frais : le trade « gagnant » est perdant.
    expect((await add(u, trade({ exitPrice: "101", fees: "2.40" }))).result).toBe("-0.40");
    expect((await add(u, trade({ side: "vente", exitPrice: "90", quantity: "1", fees: "0.5" }))).result).toBe("9.50");
    expect((await add(u, trade({ exitPrice: "101" }))).result).toBe("2.00");
  });

  test("le bilan part du résultat net : un trade mangé par ses frais compte comme perdant", async () => {
    const u = await newUser();
    await add(u, trade({ exitPrice: "101", fees: "2.40" }));
    await add(u, worth(10, { fees: "1" }));
    const summary = await getSummary(db, u);
    expect(summary).toMatchObject({ count: 2, total: "8.60", winRate: 50, averageGain: "9.00", averageLoss: "-0.40", ratio: "22.50" });
  });

  test("saisie : vide vaut zéro, virgule acceptée, négatif ou texte refusés ; la base refuse aussi", async () => {
    const base = { pair: "BTC/EUR", side: "achat", entryPrice: "100", exitPrice: "110", quantity: "1", tradedOn: "2026-01-15" };
    expect(tradeInput.parse(base).fees).toBe("0");
    expect(tradeInput.parse({ ...base, fees: "  " }).fees).toBe("0");
    expect(tradeInput.parse({ ...base, fees: "0" }).fees).toBe("0");
    expect(tradeInput.parse({ ...base, fees: "2,40" }).fees).toBe("2.40");
    for (const fees of ["-1", "abc", "1.123456789"]) {
      const result = tradeInput.safeParse({ ...base, fees });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]).toMatchObject({ path: ["fees"], message: "Les frais doivent être un nombre positif ou nul (8 décimales au plus)." });
    }
    const u = await newUser();
    await expect(add(u, trade({ fees: "-1" }))).rejects.toThrow();
  });
});

describe("rapport gain/perte", () => {
  test("gain moyen ÷ perte moyenne en valeur absolue, deux décimales", async () => {
    const u = await newUser();
    for (const result of [20, -10, 30]) await add(u, worth(result));
    expect((await getSummary(db, u)).ratio).toBe("2.50");
    expect(formatRatio("2.50")).toBe("2,50");
  });

  test("sans trade gagnant ou sans trade perdant : pas de rapport, pas de division par zéro", async () => {
    const gains = await newUser();
    await add(gains, worth(20));
    expect((await getSummary(db, gains)).ratio).toBeNull();
    const pertes = await newUser();
    await add(pertes, worth(-20));
    expect((await getSummary(db, pertes)).ratio).toBeNull();
    const neutre = await newUser();
    await add(neutre, worth(0));
    expect((await getSummary(db, neutre)).ratio).toBeNull();
    expect((await getSummary(db, await newUser())).ratio).toBeNull();
    expect(formatRatio(null)).toBe("—");
  });
});

describe("bilan", () => {
  test("sans trade : tout est à zéro", async () => {
    expect(await getSummary(db, await newUser())).toEqual({ count: 0, total: "0.00", winRate: 0, averageGain: "0.00", averageLoss: "0.00", ratio: null, byMistake: [] });
  });

  test("résultat total, taux de réussite, gain moyen, perte moyenne", async () => {
    const u = await newUser();
    for (const result of [20, -10, 30]) await add(u, worth(result));
    expect(await getSummary(db, u)).toMatchObject({ count: 3, total: "40.00", winRate: 67, averageGain: "25.00", averageLoss: "-10.00" });
  });

  test("un trade à l'équilibre compte dans le total des trades, ni comme gain ni comme perte", async () => {
    const u = await newUser();
    for (const result of [10, 0]) await add(u, worth(result));
    expect(await getSummary(db, u)).toMatchObject({ count: 2, winRate: 50, averageGain: "10.00", averageLoss: "0.00" });
  });

  test("un résultat inférieur au demi-centime est neutre, dans la liste comme dans le bilan", async () => {
    const u = await newUser();
    const tiny = await add(u, trade({ entryPrice: "1", exitPrice: "1.004", quantity: "1" }));
    await add(u, trade({ entryPrice: "1", exitPrice: "0.996", quantity: "1" }));
    await add(u, worth(10));
    expect(tiny.result).toBe("0.00");
    // Affichés 0,00 : ni gagnants ni perdants. Seul le trade à +10 compte comme gain.
    expect(await getSummary(db, u)).toMatchObject({ count: 3, winRate: 33, averageGain: "10.00", averageLoss: "0.00", total: "10.00" });
  });

  test("le total du bilan est toujours la somme des résultats affichés dans la liste", async () => {
    const u = await newUser();
    // Trois trades à +0,004 : chacun s'affiche 0,00. Leur somme exacte (0,012) ne doit pas faire apparaître un centime.
    for (let i = 0; i < 3; i++) await add(u, trade({ entryPrice: "100", exitPrice: "100.004", quantity: "1" }));
    await add(u, trade({ entryPrice: "100", exitPrice: "100.006", quantity: "1" }));
    expect((await listTrades(db, u)).map((t) => t.result)).toEqual(["0.01", "0.00", "0.00", "0.00"]);
    expect(await getSummary(db, u)).toMatchObject({ total: "0.01", winRate: 25, averageGain: "0.01", byMistake: [{ mistake: "aucune", count: 4, total: "0.01" }] });
  });

  test("que des pertes : aucun gain moyen inventé", async () => {
    const u = await newUser();
    for (const result of [-5, -15]) await add(u, worth(result));
    expect(await getSummary(db, u)).toMatchObject({ winRate: 0, averageGain: "0.00", averageLoss: "-10.00", total: "-20.00" });
  });

  test("résultat cumulé par type d'erreur, dans l'ordre de la liste", async () => {
    const u = await newUser();
    await add(u, worth(-10, { mistake: "pas-de-plan" }));
    await add(u, worth(-5, { mistake: "pas-de-plan" }));
    await add(u, worth(-7, { mistake: "emotion" }));
    await add(u, worth(20));
    expect((await getSummary(db, u)).byMistake).toEqual([
      { mistake: "aucune", count: 1, total: "20.00" },
      { mistake: "pas-de-plan", count: 2, total: "-15.00" },
      { mistake: "emotion", count: 1, total: "-7.00" },
    ]);
  });
});

describe("isolation entre utilisateurs", () => {
  test("chacun ne voit que ses trades, dans sa liste comme dans son bilan", async () => {
    const [alice, bob] = [await newUser(), await newUser()];
    const a = await add(alice, trade());
    expect((await listTrades(db, alice)).map((t) => t.id)).toEqual([a.id]);
    expect(await listTrades(db, bob)).toEqual([]);
    expect((await getSummary(db, bob)).count).toBe(0);
    expect(await getTrade(db, bob, a.id)).toBeNull();
    expect(await getTrade(db, alice, a.id)).toMatchObject({ id: a.id, pair: "BTC/USDT" });
  });

  test("on ne peut ni modifier ni supprimer le trade d'un autre", async () => {
    const [alice, bob] = [await newUser(), await newUser()];
    const a = await add(alice, trade());

    expect(await updateTrade(db, bob, a.id, trade({ exitPrice: "1" }))).toBe(false);
    expect(await deleteTrade(db, bob, a.id)).toBe(false);
    expect(await getTrade(db, alice, a.id)).toMatchObject({ exitPrice: "110.00000000", result: "20.00" });

    expect(await updateTrade(db, alice, a.id, trade({ exitPrice: "120" }))).toBe(true);
    expect((await getTrade(db, alice, a.id))?.result).toBe("40.00");
    expect(await deleteTrade(db, alice, a.id)).toBe(true);
    expect(await deleteTrade(db, alice, a.id)).toBe(false);
  });
});

test("les trades les plus récents sont en tête ; à date égale, le dernier noté d'abord", async () => {
  const u = await newUser();
  await add(u, trade({ pair: "A", tradedOn: "2026-01-10" }));
  await add(u, trade({ pair: "B", tradedOn: "2026-01-12" }));
  await add(u, trade({ pair: "C", tradedOn: "2026-01-10" }));
  expect((await listTrades(db, u)).map((t) => t.pair)).toEqual(["B", "C", "A"]);
});

describe("limite du plan gratuit", () => {
  test("refuse au-delà de la limite ; supprimer un trade libère une place", async () => {
    const [dora, eric] = [await newUser(), await newUser()];
    const first = (await createTrade(db, dora, trade(), 2)) as Trade;
    expect(await createTrade(db, dora, trade(), 2)).toMatchObject({ pair: "BTC/USDT" });
    expect(await createTrade(db, dora, trade(), 2)).toBe("limite");
    expect(await listTrades(db, dora)).toHaveLength(2);
    // Les autres utilisateurs ne sont pas touchés.
    expect(await createTrade(db, eric, trade(), 2)).not.toBe("limite");

    await deleteTrade(db, dora, first.id);
    expect(await createTrade(db, dora, trade(), 2)).not.toBe("limite");
    expect(await createTrade(db, dora, trade(), 2)).toBe("limite");
    // Sans limite (plan Pro) : rien ne bloque.
    expect(await createTrade(db, dora, trade())).not.toBe("limite");
  });

  test("des ajouts simultanés ne dépassent pas la limite", async () => {
    const u = await newUser();
    const results = await Promise.all(Array.from({ length: 8 }, () => createTrade(db, u, trade(), 3)));
    expect(results.filter((r) => r === "limite")).toHaveLength(5);
    expect(await listTrades(db, u)).toHaveLength(3);
  });
});

test("la base refuse elle-même un prix nul ou un sens inconnu", async () => {
  const u = await newUser();
  await expect(createTrade(db, u, trade({ entryPrice: "0" }))).rejects.toThrow();
  await expect(createTrade(db, u, trade({ side: "autre" as "achat" }))).rejects.toThrow();
});

describe("validation de la saisie", () => {
  const form = { pair: " btc/usdt ", side: "achat", entryPrice: "100", exitPrice: "110,5", quantity: " 0.5 ", tradedOn: "2026-01-15" };

  test("nettoie : majuscules, virgule décimale, valeurs par défaut", () => {
    expect(tradeInput.parse(form)).toEqual({
      pair: "BTC/USDT", side: "achat", entryPrice: "100", exitPrice: "110.5", quantity: "0.5", fees: "0", tradedOn: "2026-01-15", reason: "", mistake: "aucune",
    });
  });

  test.each([
    ["paire vide", { pair: "   " }, "pair", /obligatoire/],
    ["paire trop longue", { pair: "x".repeat(21) }, "pair", /20 caractères/],
    ["sens inconnu", { side: "long" }, "side", /achat ou vente/],
    ["prix absent", { entryPrice: undefined }, "entryPrice", /obligatoire/],
    ["prix vide", { entryPrice: "" }, "entryPrice", /obligatoire/],
    ["prix à zéro", { entryPrice: "0" }, "entryPrice", /supérieur à zéro/],
    ["prix à zéro, écrit 0,00", { exitPrice: "0,00" }, "exitPrice", /supérieur à zéro/],
    ["prix négatif", { exitPrice: "-5" }, "exitPrice", /nombre/],
    ["prix en lettres", { exitPrice: "cent" }, "exitPrice", /nombre/],
    ["notation scientifique", { quantity: "1e5" }, "quantity", /nombre/],
    ["plus de 8 décimales", { quantity: "0.123456789" }, "quantity", /8 décimales/],
    ["nombre démesuré", { quantity: "1".repeat(13) }, "quantity", /nombre/],
    ["date absente", { tradedOn: "" }, "tradedOn", /obligatoire/],
    ["date mal formée", { tradedOn: "15/01/2026" }, "tradedOn", /invalide/],
    ["date impossible", { tradedOn: "2026-02-30" }, "tradedOn", /invalide/],
    ["date future", { tradedOn: "2999-01-01" }, "tradedOn", /futur/],
    ["date d'avant les cryptomonnaies", { tradedOn: "1999-01-01" }, "tradedOn", /ancienne/],
    ["paire qui dépasse la limite une fois en majuscules", { pair: "ß".repeat(20) }, "pair", /20 caractères/],
    ["quantité à zéro", { quantity: "0" }, "quantity", /supérieure à zéro/],
    ["raison trop longue", { reason: "x".repeat(501) }, "reason", /500 caractères/],
    ["erreur hors liste", { mistake: "malchance" }, "mistake", /inconnue/],
  ])("refuse : %s", (_label, change, field, message) => {
    const result = tradeInput.safeParse({ ...form, ...change });
    expect(result.success).toBe(false);
    const issue = result.error?.issues.find((i) => i.path[0] === field);
    expect(issue?.message).toMatch(message);
  });

  test("le lendemain en temps universel est accepté (fuseaux en avance), pas au-delà", () => {
    const now = new Date("2026-06-10T15:00:00Z");
    expect(latestDay(now)).toBe("2026-06-11");
    expect(tradeInput.safeParse({ ...form, tradedOn: latestDay() }).success).toBe(true);
  });
});

describe("affichage", () => {
  test.each([
    ["20.00", "+20,00", "gain"],
    ["-20.00", "−20,00", "perte"],
    ["0.00", "0,00", "neutre"],
    ["-0.00", "0,00", "neutre"],
    ["1234567.50", "+1 234 567,50", "gain"],
    ["-0.01", "−0,01", "perte"],
  ])("résultat %s", (value, text, sign) => {
    expect(formatResult(value)).toBe(text);
    expect(resultSign(value)).toBe(sign);
  });

  test("prix sans zéros inutiles, date au format français", () => {
    expect(formatDecimal("0.00001200")).toBe("0,000012");
    expect(formatDecimal("110.00000000")).toBe("110");
    expect(formatDecimal("100")).toBe("100");
    expect(formatDay("2026-03-05")).toBe("05/03/2026");
  });
});
