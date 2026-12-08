// Message de relance. Il ne dépend que de la facture, du ton, du nom du compte et du jour :
// mêmes données, même message. Aucun service extérieur, aucune part d'aléatoire.
// Les modèles sont ceux de la spec, au mot près. Ni pénalités, ni indemnité, ni mise en demeure.
// Le nom du client n'y figure pas : on écrit au client lui-même, et ce nom est un libellé interne.
import { formatAmount, formatLongDay } from "./format";
import { daysLate, daysText } from "./status";

export const TONES = ["courtois", "ferme"] as const;
export type Tone = (typeof TONES)[number];

export const TONE_LABELS: Record<Tone, string> = { courtois: "Rappel courtois", ferme: "Relance ferme" };

/** En dessous de ce retard, l'écran rappelle que le ton courtois suffit en général. */
export const SHORT_DELAY_DAYS = 8;

type Source = { number: string; amount: string; dueOn: string };
/** L'objet et le corps se copient séparément : l'objet ne doit pas finir dans le corps du message. */
export type ReminderMessage = { subject: string; body: string };

export function reminder(tone: Tone, invoice: Source, name: string, day: string): ReminderMessage {
  const amount = formatAmount(invoice.amount);
  const due = formatLongDay(invoice.dueOn);
  const late = daysText(daysLate(invoice.dueOn, day));

  if (tone === "courtois") {
    return {
      subject: `Facture ${invoice.number} — ${name} — rappel d'échéance`,
      body: [
        "Bonjour,",
        "",
        `Sauf erreur de ma part, je n'ai pas encore reçu le règlement de la facture ${invoice.number}, d'un montant de ${amount}, arrivée à échéance le ${due}. Vous la trouverez en pièce jointe.`,
        "",
        "Il s'agit sans doute d'un simple oubli : pourriez-vous m'indiquer la date à laquelle le paiement est prévu ?",
        "",
        "Si votre règlement a été émis entre-temps, merci de ne pas tenir compte de ce message.",
        "",
        "Bien cordialement,",
        name,
      ].join("\n"),
    };
  }
  return {
    subject: `Facture ${invoice.number} — ${name} — impayée, échue le ${due}`,
    body: [
      "Bonjour,",
      "",
      `La facture ${invoice.number}, d'un montant de ${amount}, était payable le ${due}. À ce jour, elle reste impayée, avec ${late} de retard. Vous la trouverez de nouveau en pièce jointe.`,
      "",
      "Je vous remercie de procéder à son règlement sous huit jours. Si un élément bloque le paiement (facture non reçue, référence manquante, désaccord sur la prestation), merci de me l'indiquer par retour afin que nous le réglions sans attendre.",
      "",
      "Cordialement,",
      name,
    ].join("\n"),
  };
}
