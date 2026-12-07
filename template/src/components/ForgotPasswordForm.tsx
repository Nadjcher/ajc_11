"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient, authErrorMessage } from "@/auth/client";
import { ui } from "./ui";
import { useHydrated } from "./useHydrated";

export function ForgotPasswordForm() {
  const ready = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!email) return setError("L'adresse e-mail est obligatoire.");

    setPending(true);
    setError("");
    try {
      const result = await authClient.requestPasswordReset({ email, redirectTo: "/reinitialisation" });
      if (result.error) {
        setError(authErrorMessage(result.error));
        return;
      }
      setSent(true);
    } catch {
      setError("Connexion au serveur impossible. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main data-ready={ready} className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Mot de passe oublié</h1>
      {sent ? (
        <p data-testid="confirmation" className="text-stone-700">
          Si un compte existe pour cette adresse, un lien vient d&apos;y être envoyé. Il est valable une heure.
        </p>
      ) : (
        <form method="post" onSubmit={submit} noValidate className="grid gap-4">
          <label className={ui.label}>
            Adresse e-mail
            <input name="email" type="email" className={ui.field} autoComplete="email" maxLength={254} />
          </label>
          {error && <p role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
          <button type="submit" disabled={!ready || pending} className={ui.primary}>
            {pending ? "Un instant…" : "Recevoir le lien"}
          </button>
        </form>
      )}
      <Link href="/connexion" className={`${ui.link} text-sm`}>Retour à la connexion</Link>
    </main>
  );
}
