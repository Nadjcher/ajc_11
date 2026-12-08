"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ui } from "@/components/ui";
import { useHydrated } from "@/components/useHydrated";
import type { FormState, Values } from "./actions";
import { MAX_PAIR, MAX_REASON, MISTAKE_LABELS, MISTAKES, type TradeField } from "./input";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  /** Modification : identifiant et valeurs du trade. */
  id?: string;
  initial?: Values;
  cancelHref?: string;
};

const empty: FormState = { errors: {}, error: null };

/** Date du jour de l'utilisateur, dans son fuseau. */
function today(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function TradeForm({ action, submitLabel, id, initial, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, empty);
  const hydrated = useHydrated();
  // Après une erreur, le formulaire reprend ce qui a été saisi ; sinon les valeurs du trade, ou un formulaire vide.
  const values: Values = state.values ?? initial ?? {};
  const fallbackDay = hydrated ? today() : "";

  // Le message est hors du libellé (sinon il en changerait le nom) et relié au champ pour les lecteurs d'écran.
  const message = (field: TradeField) =>
    state.errors[field] && (
      <p id={`erreur-${field}`} role="alert" data-testid={`erreur-${field}`} className={ui.error}>{state.errors[field]}</p>
    );
  const invalid = (field: TradeField) =>
    state.errors[field] ? { "aria-invalid": true, "aria-describedby": `erreur-${field}` } : {};

  return (
    <form action={formAction} data-ready={hydrated} noValidate className="grid gap-3 rounded-3xl border border-white/5 bg-panel p-6 shadow-panel">
      {id && <input type="hidden" name="id" value={id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <label className={ui.label}>
            Paire
            <input name="pair" {...invalid("pair")} className={ui.field} maxLength={MAX_PAIR} placeholder="BTC/USDT" autoComplete="off" autoCapitalize="characters" defaultValue={values.pair ?? ""} />
          </label>
          {message("pair")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Sens
            <select name="side" {...invalid("side")} className={ui.field} defaultValue={values.side ?? "achat"}>
              <option value="achat">Achat</option>
              <option value="vente">Vente</option>
            </select>
          </label>
          {message("side")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Prix d&apos;entrée
            <input name="entryPrice" {...invalid("entryPrice")} className={ui.field} inputMode="decimal" autoComplete="off" defaultValue={values.entryPrice ?? ""} />
          </label>
          {message("entryPrice")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Prix de sortie
            <input name="exitPrice" {...invalid("exitPrice")} className={ui.field} inputMode="decimal" autoComplete="off" defaultValue={values.exitPrice ?? ""} />
          </label>
          {message("exitPrice")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Quantité
            <input name="quantity" {...invalid("quantity")} className={ui.field} inputMode="decimal" autoComplete="off" defaultValue={values.quantity ?? ""} />
          </label>
          {message("quantity")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Date
            <input name="tradedOn" {...invalid("tradedOn")} type="date" className={ui.field} defaultValue={values.tradedOn ?? fallbackDay} />
          </label>
          {message("tradedOn")}
        </div>
      </div>
      <div className="grid gap-1">
        <label className={ui.label}>
          Raison de l&apos;entrée (facultatif)
          <textarea name="reason" {...invalid("reason")} className={ui.field} rows={2} maxLength={MAX_REASON} defaultValue={values.reason ?? ""} />
        </label>
        {message("reason")}
      </div>
      <div className="grid gap-1">
        <label className={ui.label}>
          Erreur commise
          <select name="mistake" {...invalid("mistake")} className={ui.field} defaultValue={values.mistake ?? "aucune"}>
            {MISTAKES.map((mistake) => (
              <option key={mistake} value={mistake}>{mistake === "aucune" ? "Aucune" : MISTAKE_LABELS[mistake]}</option>
            ))}
          </select>
        </label>
        {message("mistake")}
      </div>
      {state.error && (
        <p role="alert" data-testid="erreur" className={ui.error}>
          {state.error}{" "}
          {state.limit && <Link href="/app/abonnement" className={ui.link}>Passer au plan Pro</Link>}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!hydrated || pending} className={ui.primary}>{submitLabel}</button>
        {cancelHref && <Link href={cancelHref} className={ui.link}>Annuler</Link>}
      </div>
    </form>
  );
}
