"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/auth/session";
import { getDb } from "@/db";
import { FREE_INVOICE_LIMIT, LIMIT_MESSAGE } from "@/features/billing/plan";
import { getSubscription, isPro } from "@/features/billing/repo";
import { getBilling } from "@/lib/billing";
import { invoiceInput, paymentInput, type InvoiceField, type InvoiceInput } from "./input";
import * as repo from "./repo";

const FIELDS: InvoiceField[] = ["client", "number", "amount", "issuedOn", "dueOn", "paidOn"];
/** La liste, mais aussi les pages de modification et de relance de chaque facture : toutes affichent ces données. */
const refresh = () => revalidatePath("/app", "layout");
const MISSING = "Cette facture est introuvable.";

export type Values = Partial<Record<InvoiceField, string>>;
export type FormState = {
  /** Message par champ invalide. */
  errors: Partial<Record<InvoiceField, string>>;
  /** Message général (limite du plan, facture disparue). */
  error: string | null;
  /** Vrai quand le message général est la limite du plan gratuit : l'écran propose alors l'abonnement. */
  limit?: boolean;
  /** La saisie, renvoyée telle quelle pour que le formulaire la conserve après une erreur. */
  values?: Values;
};

function read(formData: FormData): { values: Values; parsed: InvoiceInput | null; errors: FormState["errors"] } {
  const values: Values = {};
  for (const field of FIELDS) {
    const raw = formData.get(field);
    if (typeof raw === "string") values[field] = raw;
  }
  const result = invoiceInput.safeParse(values);
  if (result.success) return { values, parsed: result.data, errors: {} };

  const errors: FormState["errors"] = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as InvoiceField;
    errors[field] ??= issue.message;
  }
  return { values, parsed: null, errors };
}

export async function createInvoiceAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  // Une facture s'enregistre non encaissée : l'encaissement est une action à part.
  formData.delete("paidOn");
  const { values, parsed, errors } = read(formData);
  if (!parsed) return { errors, error: null, values };

  const db = await getDb();
  // Sans paiement configuré, il n'y a pas de plans : aucune limite.
  const limited = getBilling() !== null && !isPro(await getSubscription(db, user.id));
  const created = await repo.createInvoice(db, user.id, parsed, limited ? FREE_INVOICE_LIMIT : undefined);
  if (created === "limite") return { errors: {}, error: LIMIT_MESSAGE, limit: true, values };

  refresh();
  return { errors: {}, error: null };
}

export async function updateInvoiceAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const { values, parsed, errors } = read(formData);
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { errors: {}, error: MISSING, values };
  if (!parsed) return { errors, error: null, values };

  // Filtré par utilisateur : l'identifiant de la facture d'un autre ne modifie rien.
  const updated = await repo.updateInvoice(await getDb(), user.id, id.data, parsed);
  if (!updated) return { errors: {}, error: MISSING, values };

  refresh();
  redirect("/app");
}

export type PaymentState = { error: string | null; paidOn?: string };

export async function markPaidAction(_previous: PaymentState, formData: FormData): Promise<PaymentState> {
  const user = await requireUser();
  const raw = formData.get("paidOn");
  const paidOn = typeof raw === "string" ? raw : "";
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: MISSING, paidOn };

  const db = await getDb();
  const invoice = await repo.getInvoice(db, user.id, id.data);
  if (!invoice) return { error: MISSING, paidOn };

  const parsed = paymentInput(invoice.issuedOn).safeParse({ paidOn });
  if (!parsed.success) return { error: parsed.error.issues[0].message, paidOn };

  await repo.markPaid(db, user.id, id.data, parsed.data.paidOn);
  refresh();
  return { error: null };
}

export async function deleteInvoiceAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;

  await repo.deleteInvoice(await getDb(), user.id, id.data);
  refresh();
}
