"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/auth/session";
import { getDb } from "@/db";
import { FREE_TRADE_LIMIT, LIMIT_MESSAGE } from "@/features/billing/plan";
import { getSubscription, isPro } from "@/features/billing/repo";
import { getBilling } from "@/lib/billing";
import { tradeInput, type TradeField, type TradeInput } from "./input";
import * as repo from "./repo";

const FIELDS: TradeField[] = ["pair", "side", "entryPrice", "exitPrice", "quantity", "fees", "tradedOn", "reason", "mistake"];

export type Values = Partial<Record<TradeField, string>>;
export type FormState = {
  /** Message par champ invalide. */
  errors: Partial<Record<TradeField, string>>;
  /** Message général (limite du plan, trade disparu). */
  error: string | null;
  /** Vrai quand le message général est la limite du plan gratuit : l'écran propose alors l'abonnement. */
  limit?: boolean;
  /** La saisie, renvoyée telle quelle pour que le formulaire la conserve après une erreur. */
  values?: Values;
};

function read(formData: FormData): { values: Values; parsed: TradeInput | null; errors: FormState["errors"] } {
  const values: Values = {};
  for (const field of FIELDS) {
    const raw = formData.get(field);
    if (typeof raw === "string") values[field] = raw;
  }
  const result = tradeInput.safeParse(values);
  if (result.success) return { values, parsed: result.data, errors: {} };

  const errors: FormState["errors"] = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as TradeField;
    errors[field] ??= issue.message;
  }
  return { values, parsed: null, errors };
}

export async function createTradeAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const { values, parsed, errors } = read(formData);
  if (!parsed) return { errors, error: null, values };

  const db = await getDb();
  // Sans paiement configuré, il n'y a pas de plans : aucune limite.
  const limited = getBilling() !== null && !isPro(await getSubscription(db, user.id));
  const created = await repo.createTrade(db, user.id, parsed, limited ? FREE_TRADE_LIMIT : undefined);
  if (created === "limite") return { errors: {}, error: LIMIT_MESSAGE, limit: true, values };

  revalidatePath("/app");
  return { errors: {}, error: null };
}

export async function updateTradeAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const { values, parsed, errors } = read(formData);
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { errors: {}, error: "Ce trade est introuvable.", values };
  if (!parsed) return { errors, error: null, values };

  // Filtré par utilisateur : l'identifiant du trade d'un autre ne modifie rien.
  const updated = await repo.updateTrade(await getDb(), user.id, id.data, parsed);
  if (!updated) return { errors: {}, error: "Ce trade est introuvable.", values };

  // La liste, le bilan et la page de modification de chaque trade affichent ces données.
  revalidatePath("/app", "layout");
  redirect("/app");
}

export async function deleteTradeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;

  await repo.deleteTrade(await getDb(), user.id, id.data);
  revalidatePath("/app");
}
