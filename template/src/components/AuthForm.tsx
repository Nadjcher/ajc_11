"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { authClient, authErrorMessage } from "@/auth/client";
import { MAX_NAME, MAX_PASSWORD, MIN_PASSWORD } from "@/auth/policy";
import { ui } from "./ui";

const noop = () => () => {};

export function AuthForm({ mode }: { mode: "inscription" | "connexion" }) {
  const router = useRouter();
  // Faux tant que la page n'est pas interactive : évite un envoi classique du formulaire, mot de passe dans l'URL.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const signUp = mode === "inscription";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();

    if (signUp && !name) return setError("Le nom est obligatoire.");
    if (!email) return setError("L'adresse e-mail est obligatoire.");
    if (signUp && password.length < MIN_PASSWORD) {
      return setError(`Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`);
    }
    if (!password) return setError("Le mot de passe est obligatoire.");

    setPending(true);
    setError("");
    try {
      const result = signUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(authErrorMessage(result.error));
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Connexion au serveur impossible. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main data-ready={ready} className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">{signUp ? "Créer un compte" : "Se connecter"}</h1>
      <form method="post" onSubmit={submit} noValidate className="grid gap-4">
        {signUp && (
          <label className={ui.label}>
            Nom
            <input name="name" className={ui.field} autoComplete="name" maxLength={MAX_NAME} />
          </label>
        )}
        <label className={ui.label}>
          Adresse e-mail
          <input name="email" type="email" className={ui.field} autoComplete="email" maxLength={254} />
        </label>
        <label className={ui.label}>
          Mot de passe
          <input name="password" type="password" className={ui.field} maxLength={MAX_PASSWORD}
            autoComplete={signUp ? "new-password" : "current-password"} />
          {signUp && <span className="text-stone-600">{MIN_PASSWORD} caractères au moins.</span>}
        </label>
        {error && <p role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
        <button type="submit" disabled={!ready || pending} className={ui.primary}>
          {pending ? "Un instant…" : signUp ? "Créer mon compte" : "Me connecter"}
        </button>
      </form>
      <p className="text-sm text-stone-700">
        {signUp ? "Déjà inscrit ? " : "Pas encore de compte ? "}
        <Link href={signUp ? "/connexion" : "/inscription"} className={ui.link}>
          {signUp ? "Se connecter" : "Créer un compte"}
        </Link>
      </p>
    </main>
  );
}
