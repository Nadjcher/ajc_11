"use client";

import { useState } from "react";
import { ui } from "@/components/ui";
import { deleteInvoiceAction } from "./actions";

/** Suppression en deux temps : un premier clic demande confirmation, le second supprime. */
export function DeleteInvoice({ id, label }: { id: string; label: string }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button type="button" className={ui.secondary} aria-label={`Supprimer ${label}`} onClick={() => setConfirming(true)}>
        Supprimer
      </button>
    );
  }
  return (
    <form action={deleteInvoiceAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={`${ui.secondary} border-alert text-alert`}>Confirmer la suppression</button>
      <button type="button" className={ui.link} onClick={() => setConfirming(false)}>Annuler</button>
    </form>
  );
}
