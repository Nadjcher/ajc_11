export type Line = {
  id: string;
  label: string;
  /** Quantité en centièmes (2,5 → 250). */
  quantity: number;
  /** Prix unitaire HT en centimes. */
  unitPrice: number;
};

export type Quote = {
  number: string;
  client: string;
  /** Taux de TVA en centièmes de pour cent (20 % → 2000). */
  vatRate: number;
  lines: Line[];
};

export const VAT_RATES = [
  { value: 2000, label: "20 %" },
  { value: 1000, label: "10 %" },
  { value: 550, label: "5,5 %" },
  { value: 0, label: "0 %" },
] as const;

export const EMPTY_QUOTE: Quote = { number: "", client: "", vatRate: 2000, lines: [] };

export const MAX_LABEL = 120;
const MAX_QUANTITY = 100_000 * 100;
const MAX_PRICE = 1_000_000 * 100;

/** Lit « 2,5 » ou « 2.5 » et renvoie des centièmes, ou null si ce n'est pas un nombre à deux décimales au plus. */
export function parseHundredths(input: string): number | null {
  const s = input.trim().replace(/\s/g, "").replace(",", ".");
  const m = /^(-?)(\d{1,9})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const value = Number(m[2]) * 100 + Number((m[3] ?? "").padEnd(2, "0"));
  return m[1] ? -value : value;
}

export type LineResult =
  | { ok: true; line: Omit<Line, "id"> }
  | { ok: false; error: string };

export function validateLine(input: { label: string; quantity: string; unitPrice: string }): LineResult {
  const label = input.label.trim();
  if (!label) return { ok: false, error: "La désignation est obligatoire." };
  if (label.length > MAX_LABEL) return { ok: false, error: `La désignation dépasse ${MAX_LABEL} caractères.` };

  const quantity = parseHundredths(input.quantity);
  if (quantity === null) return { ok: false, error: "La quantité doit être un nombre (deux décimales au plus)." };
  if (quantity <= 0) return { ok: false, error: "La quantité doit être supérieure à zéro." };
  if (quantity > MAX_QUANTITY) return { ok: false, error: "La quantité est trop grande." };

  const unitPrice = parseHundredths(input.unitPrice);
  if (unitPrice === null) return { ok: false, error: "Le prix doit être un nombre (deux décimales au plus)." };
  if (unitPrice < 0) return { ok: false, error: "Le prix ne peut pas être négatif." };
  if (unitPrice > MAX_PRICE) return { ok: false, error: "Le prix est trop grand." };

  return { ok: true, line: { label, quantity, unitPrice } };
}

export function lineTotal(line: Pick<Line, "quantity" | "unitPrice">): number {
  return Math.round((line.quantity * line.unitPrice) / 100);
}

export function totals(quote: Pick<Quote, "lines" | "vatRate">) {
  const ht = quote.lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const vat = Math.round((ht * quote.vatRate) / 10_000);
  return { ht, vat, ttc: ht + vat };
}

const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
export function formatEuro(cents: number): string {
  return euro.format(cents / 100);
}

const quantityFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
export function formatQuantity(hundredths: number): string {
  return quantityFormat.format(hundredths / 100);
}

/** Relit un devis enregistré ; tout contenu inattendu donne un devis vide plutôt qu'une erreur. */
export function parseQuote(raw: string | null): Quote {
  if (!raw) return EMPTY_QUOTE;
  try {
    const data = JSON.parse(raw) as Partial<Quote>;
    const isInt = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n);
    if (typeof data.number !== "string" || typeof data.client !== "string" || !Array.isArray(data.lines)) {
      return EMPTY_QUOTE;
    }
    const vatRate = VAT_RATES.some((r) => r.value === data.vatRate) ? (data.vatRate as number) : 2000;
    const lines = data.lines.filter(
      (l): l is Line =>
        !!l && typeof l.id === "string" && typeof l.label === "string" &&
        isInt(l.quantity) && l.quantity > 0 && isInt(l.unitPrice) && l.unitPrice >= 0,
    );
    return { number: data.number, client: data.client, vatRate, lines };
  } catch {
    return EMPTY_QUOTE;
  }
}
