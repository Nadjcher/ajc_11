// Texte de relance. Il ne dépend que de la facture, du ton, du nom du compte et du jour :
// mêmes données, même texte. Aucun service extérieur, aucune part d'aléatoire.
// Les modèles sont ceux de la spec, au mot près. Ni pénalités, ni indemnité, ni mise en demeure.
import { formatAmount, formatLongDay } from "./format";
import { daysLate, daysText } from "./status";

export const TONES = ["courtois", "ferme"] as const;
export type Tone = (typeof TONES)[number];

export const TONE_LABELS: Record<Tone, string> = { courtois: "Rappel courtois", ferme: "Relance ferme" };

type Source = { client: string; number: string; amount: string; dueOn: string };

export function reminderText(tone: Tone, invoice: Source, name: string, day: string): string {
  const amount = formatAmount(invoice.amount);
  const due = formatLongDay(invoice.dueOn);
  const late = daysText(daysLate(invoice.dueOn, day));

  if (tone === "courtois") {
    return [
      `Objet : Facture ${invoice.number} — petit rappel`,
      "",
      "Bonjour,",
      "",
      `Sauf erreur de ma part, la facture ${invoice.number} adressée à ${invoice.client}, d'un montant de ${amount}, arrivée à échéance le ${due}, n'a pas encore été réglée. Il s'agit peut-être d'un simple oubli ou d'un règlement en cours de traitement.`,
      "",
      "Pourriez-vous me dire où en est son paiement ? Si le virement est déjà parti, ne tenez pas compte de ce message.",
      "",
      "Je vous remercie par avance.",
      "",
      "Bien cordialement,",
      name,
    ].join("\n");
  }
  return [
    `Objet : Facture ${invoice.number} — en retard de ${late}`,
    "",
    "Bonjour,",
    "",
    `La facture ${invoice.number} adressée à ${invoice.client}, d'un montant de ${amount}, était payable le ${due}. Elle est aujourd'hui en retard de ${late} et reste impayée.`,
    "",
    "Je vous demande de procéder à son règlement par virement dès réception de ce message ou, à défaut, de m'indiquer par retour la date précise à laquelle il sera effectué.",
    "",
    "Cordialement,",
    name,
  ].join("\n");
}
