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
  // L'aide est reliée au champ comme le message d'erreur : un lecteur d'écran lit les deux.
  const described = (field: TradeField, hint = false) => {
    const ids = [hint && `aide-${field}`, state.errors[field] && `erreur-${field}`].filter(Boolean).join(" ");
    return { ...(state.errors[field] ? { "aria-invalid": true } : {}), ...(ids ? { "aria-describedby": ids } : {}) };
  };
  const invalid = (field: TradeField) => described(field);
  const hint = (field: TradeField, text: string) => (
    <p id={`aide-${field}`} data-testid={`aide-${field}`} className="text-xs text-dim">{text}</p>
  );

  return (
    // autoComplete="off" sur le formulaire : après une sortie complète de l'app puis un retour arrière, le navigateur
    // ne restaure pas d'anciennes saisies (ni celles d'un autre formulaire de la page) à la place des valeurs enregistrées.
    <form action={formAction} autoComplete="off" data-ready={hydrated} noValidate className="grid gap-3 rounded-3xl border border-white/5 bg-panel p-6 shadow-panel">
      {id && <input type="hidden" name="id" value={id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <label className={ui.label}>
            Paire
            <input name="pair" {...described("pair", true)} className={ui.field} maxLength={MAX_PAIR} placeholder="BTC/EUR" autoComplete="off" autoCapitalize="characters" defaultValue={values.pair ?? ""} />
          </label>
          {hint("pair", "Paire cotée en euro, en dollar ou en stablecoin (par exemple BTC/EUR). Gardez la même monnaie pour tous vos trades.")}
          {message("pair")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Sens de la position
            <select name="side" {...invalid("side")} className={ui.field} defaultValue={values.side ?? "achat"}>
              <option value="achat">Achat puis revente (long)</option>
              <option value="vente">Vente à découvert (short)</option>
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
            <input name="quantity" {...described("quantity", true)} className={ui.field} inputMode="decimal" autoComplete="off" defaultValue={values.quantity ?? ""} />
          </label>
          {hint("quantity", "Nombre d'unités achetées ou vendues (taille totale de la position, levier compris).")}
          {message("quantity")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Frais payés (facultatif)
            <input name="fees" {...described("fees", true)} className={ui.field} inputMode="decimal" autoComplete="off" defaultValue={values.fees ?? ""} />
          </label>
          {hint("fees", "Total des frais de ce trade, achat et revente additionnés, dans la même monnaie que les prix. Laissez vide si vous ne les connaissez pas.")}
          {message("fees")}
        </div>
        <div className="grid gap-1 sm:col-span-2">
          <label className={ui.label}>
            Date de clôture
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
