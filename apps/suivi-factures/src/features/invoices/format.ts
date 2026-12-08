/** Espace insécable : un montant ou une date ne se coupe pas en fin de ligne. */
const NBSP = " ";

/**
 * Affiche un montant tenu par la base (texte décimal) : `1200.5` devient `1 200,50 €`.
 * Travaille sur le texte : aucune conversion en nombre flottant.
 */
export function formatAmount(value: string): string {
  const [whole, cents = ""] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, NBSP);
  return `${grouped},${cents.padEnd(2, "0").slice(0, 2)}${NBSP}€`;
}

/** Valeur d'un champ de saisie : `1200.50` devient `1200,50`. */
export function amountField(value: string): string {
  return value.replace(".", ",");
}

/** `2026-03-05` devient `05/03/2026`. */
export function formatDay(value: string): string {
  const [y, m, d] = value.split("-");
  return `${d}/${m}/${y}`;
}

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** `2026-11-26` devient `26 novembre 2026` ; le premier du mois s'écrit `1er`. */
export function formatLongDay(value: string): string {
  const [y, m, d] = value.split("-").map(Number);
  return `${d === 1 ? "1er" : d} ${MONTHS[m - 1]} ${y}`;
}
