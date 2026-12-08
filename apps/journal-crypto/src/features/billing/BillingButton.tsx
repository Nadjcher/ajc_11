"use client";

import { useState } from "react";
import { ui } from "@/components/ui";
import type { Redirection } from "./actions";

/** Demande une adresse au serveur puis y conduit le navigateur (page de paiement ou espace client). */
export function BillingButton({ action, label, primary = false }: { action: () => Promise<Redirection>; label: string; primary?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" disabled={pending} className={primary ? ui.primary : ui.secondary}
        onClick={async () => {
          setPending(true);
          setError("");
          try {
            const result = await action();
            if ("url" in result) {
              window.location.assign(result.url);
              return;
            }
            setError(result.error);
          } catch {
            setError("Connexion au serveur impossible. Réessayez.");
          }
          setPending(false);
        }}>
        {pending ? "Un instant…" : label}
      </button>
      {error && <p role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
    </div>
  );
}
