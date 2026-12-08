"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient, authErrorField, authErrorMessage } from "@/auth/client";
import { MAX_PASSWORD } from "@/auth/policy";
import { ui } from "@/components/ui";
import { useFieldError } from "@/components/useFieldError";
import { useHydrated } from "@/components/useHydrated";

/** Suppression du compte : irréversible, donc confirmée par le mot de passe et une case explicite. */
export function DeleteAccount({ subscribed }: { subscribed: boolean }) {
  const router = useRouter();
  const ready = useHydrated();
  const [pending, setPending] = useState(false);
  const { message: error, messageId, fail, clear, unmark, mark } = useFieldError();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    if (!password) return fail("Le mot de passe est obligatoire.", "password");
    if (data.get("confirm") !== "on") return fail("Cochez la case pour confirmer la suppression.", "confirm");

    setPending(true);
    clear();
    try {
      const result = await authClient.deleteUser({ password });
      if (result.error) {
        fail(authErrorMessage(result.error), authErrorField(result.error));
        setPending(false);
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      fail("Connexion au serveur impossible. Réessayez.");
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} onInput={unmark} noValidate data-ready={ready} className="grid gap-3">
      <p className="text-dim">
        Votre compte et toutes vos données sont effacés immédiatement et définitivement.
        {subscribed && " Votre abonnement est résilié sur-le-champ, sans remboursement de la période en cours."}
      </p>
      <label className={ui.label}>
        Mot de passe
        <input name="password" type="password" {...mark("password")} className={ui.field} autoComplete="current-password" maxLength={MAX_PASSWORD} />
      </label>
      <label className="flex items-start gap-2 text-sm text-dim">
        <input name="confirm" type="checkbox" {...mark("confirm")} className="mt-1 aria-invalid:outline-2 aria-invalid:outline-offset-2 aria-invalid:outline-alert" />
        <span>Je comprends que cette suppression est définitive.</span>
      </label>
      {error && <p id={messageId} role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
      <button type="submit" disabled={!ready || pending} className={`${ui.secondary} justify-self-start border-alert text-alert`}>
        {pending ? "Un instant…" : "Supprimer mon compte"}
      </button>
    </form>
  );
}
