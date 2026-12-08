"use client";

import { useActionState, useState } from "react";
import { ui } from "@/components/ui";
import { markPaidAction, type PaymentState } from "./actions";

const empty: PaymentState = { error: null };

/** Encaissement en deux temps : un premier clic ouvre la date de paiement (aujourd'hui par défaut), le second enregistre. */
export function MarkPaid({ id, label, today }: { id: string; label: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(markPaidAction, empty);
  if (!open) {
    return (
      <button type="button" className={ui.secondary} aria-label={`Encaisser ${label}`} onClick={() => setOpen(true)}>
        Encaisser
      </button>
    );
  }
  const errorId = `erreur-paiement-${id}`;
  return (
    <form action={formAction} autoComplete="off" noValidate className="grid w-full gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-end gap-2">
        <label className={`${ui.label} min-w-40 flex-1`}>
          Date de paiement
          <input
            name="paidOn"
            type="date"
            className={ui.field}
            defaultValue={state.paidOn ?? today}
            {...(state.error ? { "aria-invalid": true, "aria-describedby": errorId } : {})}
          />
        </label>
        <button type="submit" disabled={pending} className={ui.secondary}>Confirmer l&apos;encaissement</button>
        <button type="button" className={ui.link} onClick={() => setOpen(false)}>Annuler</button>
      </div>
      {state.error && <p id={errorId} role="alert" data-testid="erreur-paiement" className={ui.error}>{state.error}</p>}
    </form>
  );
}
