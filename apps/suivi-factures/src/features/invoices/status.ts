// Statut d'une facture, déduit de ses dates. Aucune saisie, aucun stockage.
// Les jours sont des textes AAAA-MM-JJ : ils se comparent tels quels.

export const STATUSES = ["attente", "retard", "encaissee"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  attente: "En attente",
  retard: "En retard",
  encaissee: "Encaissée",
};

/** Le jour courant à Paris, pour tous les utilisateurs (voir la spec). */
export function today(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** `day` décalé de `offset` jours. */
export function addDays(day: string, offset: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10);
}

/** Une facture qui échoit aujourd'hui n'est pas en retard. */
export function statusOf(invoice: { dueOn: string; paidOn: string | null }, day: string): Status {
  if (invoice.paidOn) return "encaissee";
  return invoice.dueOn < day ? "retard" : "attente";
}

/** Nombre de jours entre l'échéance et `day`. Zéro ou moins : pas de retard. */
export function daysLate(dueOn: string, day: string): number {
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${dueOn}T00:00:00Z`)) / 86_400_000);
}

/** « 1 jour » ou « 12 jours ». */
export function daysText(days: number): string {
  return days === 1 ? "1 jour" : `${days} jours`;
}
