import { z } from "zod";
import { today } from "./status";

export const MAX_CLIENT = 80;
export const MAX_NUMBER = 40;

/** Montant strictement positif, gardé sous forme de texte pour rester exact. Virgule ou point, 2 décimales au plus. */
const amount = z
  .string({ error: "Le montant est obligatoire." })
  .trim()
  .min(1, "Le montant est obligatoire.")
  .transform((value) => value.replace(/\s/g, "").replace(/€$/, "").replace(",", "."))
  .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), "Le montant doit être un nombre, avec 2 décimales au plus (exemple : 1200,50).")
  .refine((value) => /[1-9]/.test(value), "Le montant doit être supérieur à zéro.")
  .refine((value) => value.split(".")[0].replace(/^0+(?=\d)/, "").length <= 7, "Le montant ne peut pas dépasser 9 999 999,99 €.");

const isDay = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

function day(label: string) {
  return z
    .string({ error: `${label} est obligatoire.` })
    .min(1, `${label} est obligatoire.`)
    .refine(isDay, `${label} est invalide.`)
    .refine((value) => value >= "2000-01-01", `${label} est trop ancienne.`)
    .refine((value) => value <= "2100-12-31", `${label} est trop lointaine.`);
}

/** Date de paiement : cohérente avec la date d'émission, et pas dans le futur. */
function checkPaidOn(paidOn: string | null, issuedOn: string, ctx: z.RefinementCtx) {
  if (!paidOn) return;
  if (isDay(issuedOn) && paidOn < issuedOn) {
    ctx.addIssue({ code: "custom", path: ["paidOn"], message: "La date de paiement ne peut pas précéder la date d'émission." });
  } else if (paidOn > today()) {
    ctx.addIssue({ code: "custom", path: ["paidOn"], message: "La date de paiement ne peut pas être dans le futur." });
  }
}

export const invoiceInput = z
  .object({
    client: z.string({ error: "Le client est obligatoire." }).trim().min(1, "Le client est obligatoire.").max(MAX_CLIENT, `Le client dépasse ${MAX_CLIENT} caractères.`),
    number: z.string({ error: "Le numéro est obligatoire." }).trim().min(1, "Le numéro est obligatoire.").max(MAX_NUMBER, `Le numéro dépasse ${MAX_NUMBER} caractères.`),
    amount,
    issuedOn: day("La date d'émission"),
    dueOn: day("La date d'échéance"),
    /** Vide : la facture n'est pas encaissée. */
    paidOn: z.union([z.literal("").transform(() => null), day("La date de paiement")]).nullable().default(null),
  })
  .superRefine((value, ctx) => {
    if (value.issuedOn > today()) {
      ctx.addIssue({ code: "custom", path: ["issuedOn"], message: "La date d'émission ne peut pas être dans le futur." });
    }
    if (value.dueOn < value.issuedOn) {
      ctx.addIssue({ code: "custom", path: ["dueOn"], message: "La date d'échéance ne peut pas précéder la date d'émission." });
    }
    checkPaidOn(value.paidOn, value.issuedOn, ctx);
  });

export type InvoiceInput = z.infer<typeof invoiceInput>;
export type InvoiceField = keyof InvoiceInput;

/** La date de paiement seule, pour marquer une facture encaissée. `issuedOn` vient de la facture enregistrée. */
export function paymentInput(issuedOn: string) {
  return z
    .object({ paidOn: day("La date de paiement") })
    .superRefine((value, ctx) => checkPaidOn(value.paidOn, issuedOn, ctx));
}
