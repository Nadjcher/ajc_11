"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient, authErrorMessage } from "@/auth/client";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/auth/policy";
import { ui } from "./ui";
import { useHydrated } from "./useHydrated";

export function ResetPasswordForm() {
  const router = useRouter();
  const ready = useHydrated();
  const params = useSearchParams();
  const token = params.get("token");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !token) return;
    const newPassword = String(new FormData(event.currentTarget).get("password") ?? "");
    if (newPassword.length < MIN_PASSWORD) {
      return setError(`Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`);
    }

    setPending(true);
    setError("");
    try {
      const result = await authClient.resetPassword({ newPassword, token });
      if (result.error) {
        setError(authErrorMessage(result.error));
        return;
      }
      router.push("/connexion?reinitialise=1");
    } catch {
      setError("Connexion au serveur impossible. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  if (!token) {
    return (
      <main data-ready={ready} className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-bold">Lien non valable</h1>
        <p data-testid="erreur" className="text-stone-700">Ce lien est incomplet, déjà utilisé ou expiré.</p>
        <Link href="/mot-de-passe-oublie" className={ui.link}>Demander un nouveau lien</Link>
      </main>
    );
  }

  return (
    <main data-ready={ready} className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Nouveau mot de passe</h1>
      <form method="post" onSubmit={submit} noValidate className="grid gap-4">
        <label className={ui.label}>
          Nouveau mot de passe
          <input name="password" type="password" className={ui.field} maxLength={MAX_PASSWORD} autoComplete="new-password" />
          <span className="text-stone-600">{MIN_PASSWORD} caractères au moins.</span>
        </label>
        {error && <p role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
        <button type="submit" disabled={!ready || pending} className={ui.primary}>
          {pending ? "Un instant…" : "Enregistrer"}
        </button>
      </form>
    </main>
  );
}
