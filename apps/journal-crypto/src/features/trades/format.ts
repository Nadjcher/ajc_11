/**
 * Affiche un résultat calculé par la base (texte décimal, deux décimales) : `+20,00`, `−20,00`, `0,00`.
 * Travaille sur le texte : aucune conversion en nombre flottant.
 */
export function formatResult(value: string): string {
  const negative = value.startsWith("-");
  const [whole, cents = "00"] = value.replace("-", "").split(".");
  const zero = !/[1-9]/.test(value);
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, " ");
  return `${zero ? "" : negative ? "−" : "+"}${grouped},${cents.padEnd(2, "0")}`;
}

/** Rapport gain/perte : `2.50` devient `2,50` ; absent, un tiret. */
export function formatRatio(value: string | null): string {
  return value === null ? "—" : value.replace(".", ",");
}

/** Signe d'un résultat, pour la couleur. */
export function resultSign(value: string): "gain" | "perte" | "neutre" {
  if (!/[1-9]/.test(value)) return "neutre";
  return value.startsWith("-") ? "perte" : "gain";
}

/** Affiche un prix ou une quantité sans zéros inutiles : `0.00001200` devient `0,000012`. */
export function formatDecimal(value: string): string {
  const trimmed = value.includes(".") ? value.replace(/0+$/, "").replace(/\.$/, "") : value;
  return trimmed.replace(".", ",");
}

/** `2026-03-05` devient `05/03/2026`. */
export function formatDay(value: string): string {
  const [y, m, d] = value.split("-");
  return `${d}/${m}/${y}`;
}
