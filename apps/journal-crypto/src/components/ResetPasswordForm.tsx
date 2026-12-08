"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient, authErrorField, authErrorMessage } from "@/auth/client";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/auth/policy";
import { ui } from "./ui";
import { useFieldError } from "./useFieldError";
import { useHydrated } from "./useHydrated";

export function ResetPasswordForm() {
  const router = useRouter();
  const ready = useHydrated();
  const params = useSearchParams();
  const token = params.get("token");
  const [pending, setPending] = useState(false);
  const { message: error, messageId, fail, clear, unmark, mark } = useFieldError();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !token) return;
    const newPassword = String(new FormData(event.currentTarget).get("password") ?? "");
    if (newPassword.length < MIN_PASSWORD) {
      return fail(`Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`, "password");
    }

    setPending(true);
    clear();
    try {
      const result = await authClient.resetPassword({ newPassword, token });
      if (result.error) {
        fail(authErrorMessage(result.error), authErrorField(result.error));
        return;
      }
      router.push("/connexion?reinitialise=1");
    } catch {
      fail("Connexion au serveur impossible. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  if (!token) {
    return (
      <main data-ready={ready} className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
        <h1 className="text-3xl">Lien non valable</h1>
        <p data-testid="erreur" className="text-dim">Ce lien est incomplet, déjà utilisé ou expiré.</p>
        <Link href="/mot-de-passe-oublie" className={ui.link}>Demander un nouveau lien</Link>
      </main>
    );
  }

  return (
    <main data-ready={ready} className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl">Nouveau mot de passe</h1>
      <form method="post" onSubmit={submit} onInput={unmark} noValidate className="grid gap-4">
        <label className={ui.label}>
          Nouveau mot de passe
          <input name="password" type="password" {...mark("password")} className={ui.field} maxLength={MAX_PASSWORD} autoComplete="new-password" />
          <span className="text-dim">{MIN_PASSWORD} caractères au moins.</span>
        </label>
        {error && <p id={messageId} role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
        <button type="submit" disabled={!ready || pending} className={ui.primary}>
          {pending ? "Un instant…" : "Enregistrer"}
        </button>
      </form>
    </main>
  );
}
