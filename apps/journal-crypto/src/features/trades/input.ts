import { z } from "zod";

export const MAX_PAIR = 20;
export const MAX_REASON = 500;

export const SIDES = ["achat", "vente"] as const;
export type Side = (typeof SIDES)[number];

/** Liste fermée : c'est ce qui rend le bilan par erreur exploitable. */
export const MISTAKES = ["aucune", "pas-de-plan", "sortie-tardive", "position-trop-grosse", "emotion"] as const;
export type Mistake = (typeof MISTAKES)[number];

export const MISTAKE_LABELS: Record<Mistake, string> = {
  aucune: "Sans erreur notée",
  "pas-de-plan": "Pas de plan",
  "sortie-tardive": "Sortie trop tardive",
  "position-trop-grosse": "Position trop grosse",
  emotion: "Émotion",
};

/**
 * Nombre décimal strictement positif, gardé sous forme de texte pour rester exact.
 * Accepte la virgule ou le point, 8 décimales au plus (les petites cryptomonnaies ont des prix très bas).
 */
function decimal(label: string, greater = "supérieur") {
  return z
    .string({ error: `${label} est obligatoire.` })
    .trim()
    .min(1, `${label} est obligatoire.`)
    .transform((value) => value.replace(/\s/g, "").replace(",", "."))
    .refine((value) => /^\d{1,12}(\.\d{1,8})?$/.test(value), `${label} doit être un nombre (8 décimales au plus).`)
    .refine((value) => /[1-9]/.test(value), `${label} doit être ${greater} à zéro.`);
}

/** Frais du trade : facultatifs, positifs ou nuls. Vides, ils valent zéro. */
const fees = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s/g, "").replace(",", ".") || "0")
  .refine((value) => /^\d{1,12}(\.\d{1,8})?$/.test(value), "Les frais doivent être un nombre positif ou nul (8 décimales au plus).")
  .default("0");

/** Dernier jour acceptable, au format AAAA-MM-JJ. */
export function latestDay(now = new Date()): string {
  // Le serveur ignore le fuseau de l'utilisateur : « aujourd'hui » chez lui peut être « demain » en temps universel.
  return new Date(now.getTime() + 24 * 3600 * 1000).toISOString().slice(0, 10);
}

const day = z
  .string({ error: "La date est obligatoire." })
  .min(1, "La date est obligatoire.")
  .refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value), "La date est invalide.")
  .refine((value) => value >= "2009-01-01", "La date est trop ancienne.")
  .refine((value) => value <= latestDay(), "La date ne peut pas être dans le futur.");

export const tradeInput = z.object({
  pair: z
    .string({ error: "La paire est obligatoire." })
    .trim()
    .min(1, "La paire est obligatoire.")
    .max(MAX_PAIR, `La paire dépasse ${MAX_PAIR} caractères.`)
    .transform((value) => value.toUpperCase())
    // La mise en majuscules peut allonger le texte (« ß » devient « SS ») : la limite vaut pour ce qui est enregistré.
    .refine((value) => value.length <= MAX_PAIR, `La paire dépasse ${MAX_PAIR} caractères.`),
  side: z.enum(SIDES, { error: "Choisissez le sens de la position." }),
  entryPrice: decimal("Le prix d'entrée"),
  exitPrice: decimal("Le prix de sortie"),
  quantity: decimal("La quantité", "supérieure"),
  fees,
  tradedOn: day,
  reason: z.string().trim().max(MAX_REASON, `La raison dépasse ${MAX_REASON} caractères.`).default(""),
  mistake: z.enum(MISTAKES, { error: "Erreur inconnue." }).default("aucune"),
});

export type TradeInput = z.infer<typeof tradeInput>;
export type TradeField = keyof TradeInput;
