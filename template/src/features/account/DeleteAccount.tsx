"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient, authErrorMessage } from "@/auth/client";
import { MAX_PASSWORD } from "@/auth/policy";
import { ui } from "@/components/ui";
import { useHydrated } from "@/components/useHydrated";

/** Suppression du compte : irréversible, donc confirmée par le mot de passe et une case explicite. */
export function DeleteAccount({ subscribed }: { subscribed: boolean }) {
  const router = useRouter();
  const ready = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    if (!password) return setError("Le mot de passe est obligatoire.");
    if (data.get("confirm") !== "on") return setError("Cochez la case pour confirmer la suppression.");

    setPending(true);
    setError("");
    try {
      const result = await authClient.deleteUser({ password });
      if (result.error) {
        setError(authErrorMessage(result.error));
        setPending(false);
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Connexion au serveur impossible. Réessayez.");
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} noValidate data-ready={ready} className="grid gap-3">
      <p className="text-stone-700">
        Votre compte et toutes vos données sont effacés immédiatement et définitivement.
        {subscribed && " Votre abonnement est résilié sur-le-champ, sans remboursement de la période en cours."}
      </p>
      <label className={ui.label}>
        Mot de passe
        <input name="password" type="password" className={ui.field} autoComplete="current-password" maxLength={MAX_PASSWORD} />
      </label>
      <label className="flex items-start gap-2 text-sm text-stone-700">
        <input name="confirm" type="checkbox" className="mt-1" />
        <span>Je comprends que cette suppression est définitive.</span>
      </label>
      {error && <p role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
      <button type="submit" disabled={!ready || pending} className={`${ui.secondary} justify-self-start border-red-700 text-red-700`}>
        {pending ? "Un instant…" : "Supprimer mon compte"}
      </button>
    </form>
  );
}
