"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ui } from "@/components/ui";
import { useHydrated } from "@/components/useHydrated";
import type { FormState, Values } from "./actions";
import { MAX_CLIENT, MAX_NUMBER, type InvoiceField } from "./input";

type Props = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  /** Le jour courant, fourni par le serveur : date d'émission par défaut. */
  today: string;
  /** Modification : identifiant et valeurs de la facture. Le formulaire montre alors la date de paiement. */
  id?: string;
  initial?: Values;
  cancelHref?: string;
};

const empty: FormState = { errors: {}, error: null };

export function InvoiceForm({ action, submitLabel, today, id, initial, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, empty);
  const hydrated = useHydrated();
  // Après une erreur, le formulaire reprend ce qui a été saisi ; sinon les valeurs de la facture, ou un formulaire vide.
  const values: Values = state.values ?? initial ?? {};

  // Le message est hors du libellé (sinon il en changerait le nom) et relié au champ pour les lecteurs d'écran.
  const message = (field: InvoiceField) =>
    state.errors[field] && (
      <p id={`erreur-${field}`} role="alert" data-testid={`erreur-${field}`} className={ui.error}>{state.errors[field]}</p>
    );
  const invalid = (field: InvoiceField) =>
    state.errors[field] ? { "aria-invalid": true, "aria-describedby": `erreur-${field}` } : {};

  return (
    // autoComplete="off" sur le formulaire : après une sortie complète de l'app puis un retour arrière, le navigateur
    // ne restaure pas d'anciennes saisies (ni celles d'un autre formulaire de la page) à la place des valeurs enregistrées.
    <form action={formAction} autoComplete="off" data-ready={hydrated} noValidate className={`${ui.card} grid gap-3`}>
      {id && <input type="hidden" name="id" value={id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <label className={ui.label}>
            Client
            <input name="client" {...invalid("client")} className={ui.field} maxLength={MAX_CLIENT} autoComplete="off" defaultValue={values.client ?? ""} />
          </label>
          {message("client")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Numéro de facture
            <input name="number" {...invalid("number")} className={ui.field} maxLength={MAX_NUMBER} placeholder="F-2026-014" autoComplete="off" defaultValue={values.number ?? ""} />
          </label>
          {message("number")}
        </div>
        <div className="grid gap-1 sm:col-span-2">
          <label className={ui.label}>
            Montant à payer (TTC, ou net si vous êtes en franchise de TVA), en €
            <input name="amount" {...invalid("amount")} className={ui.field} inputMode="decimal" placeholder="1200,00" autoComplete="off" defaultValue={values.amount ?? ""} />
          </label>
          {message("amount")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Date d&apos;émission
            <input name="issuedOn" {...invalid("issuedOn")} type="date" className={ui.field} defaultValue={values.issuedOn ?? today} />
          </label>
          {message("issuedOn")}
        </div>
        <div className="grid gap-1">
          <label className={ui.label}>
            Date d&apos;échéance
            <input name="dueOn" {...invalid("dueOn")} type="date" className={ui.field} defaultValue={values.dueOn ?? ""} />
          </label>
          {message("dueOn")}
        </div>
        {id && (
          <div className="grid gap-1 sm:col-span-2">
            <label className={ui.label}>
              Date de paiement (vide si la facture n&apos;est pas encaissée)
              <input name="paidOn" {...invalid("paidOn")} type="date" className={ui.field} defaultValue={values.paidOn ?? ""} />
            </label>
            {message("paidOn")}
          </div>
        )}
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
