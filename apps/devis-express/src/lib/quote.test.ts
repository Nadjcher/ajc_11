import { describe, expect, test } from "vitest";
import { EMPTY_QUOTE, formatEuro, lineTotal, parseHundredths, parseQuote, totals, validateLine } from "./quote";

describe("parseHundredths", () => {
  test.each([
    ["2,5", 250], ["2.5", 250], ["40", 4000], [" 1 200,05 ", 120005], ["0", 0], ["-3", -300],
  ])("%s → %i", (input, expected) => expect(parseHundredths(input)).toBe(expected));
  test.each(["", "abc", "1,234", "1e3", "1,2,3", "--1"])("%s est refusé", (input) =>
    expect(parseHundredths(input)).toBeNull());
});

describe("validateLine", () => {
  const ok = { label: "Pose", quantity: "1", unitPrice: "10" };
  test("accepte une ligne correcte et nettoie la désignation", () => {
    expect(validateLine({ ...ok, label: "  Pose  " })).toEqual({
      ok: true, line: { label: "Pose", quantity: 100, unitPrice: 1000 },
    });
  });
  test("accepte un prix nul", () => expect(validateLine({ ...ok, unitPrice: "0" }).ok).toBe(true));
  test.each([
    [{ ...ok, label: "   " }], [{ ...ok, label: "x".repeat(121) }],
    [{ ...ok, quantity: "0" }], [{ ...ok, quantity: "-1" }], [{ ...ok, quantity: "deux" }],
    [{ ...ok, unitPrice: "-1" }], [{ ...ok, unitPrice: "" }], [{ ...ok, unitPrice: "99999999" }],
  ])("refuse %o", (input) => expect(validateLine(input).ok).toBe(false));
});

describe("totaux", () => {
  test("total de ligne arrondi au centime", () => {
    expect(lineTotal({ quantity: 250, unitPrice: 4000 })).toBe(10000);
    expect(lineTotal({ quantity: 33, unitPrice: 1000 })).toBe(330);
    expect(lineTotal({ quantity: 150, unitPrice: 333 })).toBe(500);
  });
  test("HT, TVA et TTC", () => {
    const lines = [
      { id: "a", label: "a", quantity: 250, unitPrice: 4000 },
      { id: "b", label: "b", quantity: 100, unitPrice: 999 },
    ];
    expect(totals({ lines, vatRate: 2000 })).toEqual({ ht: 10999, vat: 2200, ttc: 13199 });
    expect(totals({ lines, vatRate: 550 })).toEqual({ ht: 10999, vat: 605, ttc: 11604 });
    expect(totals({ lines: [], vatRate: 2000 })).toEqual({ ht: 0, vat: 0, ttc: 0 });
  });
  test("format en euros", () => expect(formatEuro(123450).replace(/\s/g, " ")).toBe("1 234,50 €"));
});

describe("parseQuote", () => {
  test("contenu absent ou corrompu → devis vide", () => {
    expect(parseQuote(null)).toEqual(EMPTY_QUOTE);
    expect(parseQuote("{pas du json")).toEqual(EMPTY_QUOTE);
    expect(parseQuote('{"lines":"x"}')).toEqual(EMPTY_QUOTE);
  });
  test("écarte les lignes invalides et un taux inconnu", () => {
    const raw = JSON.stringify({
      number: "D-1", client: "Dupont", vatRate: 1234,
      lines: [{ id: "a", label: "ok", quantity: 100, unitPrice: 500 }, { id: "b", label: "ko", quantity: -1, unitPrice: 5 }, null],
    });
    expect(parseQuote(raw)).toEqual({
      number: "D-1", client: "Dupont", vatRate: 2000,
      lines: [{ id: "a", label: "ok", quantity: 100, unitPrice: 500 }],
    });
  });
});
