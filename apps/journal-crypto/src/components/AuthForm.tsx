"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient, authErrorMessage } from "@/auth/client";
import { MAX_NAME, MAX_PASSWORD, MIN_PASSWORD } from "@/auth/policy";
import { TERMS_VERSION } from "@/legal/config";
import { ui } from "./ui";
import { useHydrated } from "./useHydrated";

export function AuthForm({ mode }: { mode: "inscription" | "connexion" }) {
  const router = useRouter();
  const ready = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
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
    if (signUp && data.get("terms") !== "on") return setError("Vous devez accepter les conditions générales.");

    setPending(true);
    setError("");
    // `acceptedTerms` : la version des conditions affichées. Le serveur la contrôle puis écrit lui-même la preuve.
    const registration = { name, email, password, callbackURL: "/app", acceptedTerms: TERMS_VERSION };
    try {
      const result = signUp
        ? await authClient.signUp.email(registration)
        : await authClient.signIn.email({ email, password, callbackURL: "/app" });
      if (result.error) {
        setError(authErrorMessage(result.error));
        return;
      }
      if (signUp) {
        // Même écran que l'adresse soit nouvelle ou déjà inscrite : on ne révèle pas qui a un compte.
        setSentTo(email);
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

  if (sentTo) {
    return (
      <main data-ready className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-bold">Vérifiez votre boîte</h1>
        <p data-testid="confirmation" className="break-words text-stone-700">
          Nous avons écrit à <strong>{sentTo}</strong>. Ouvrez le lien reçu pour activer votre compte.
        </p>
        <p className="text-sm text-stone-700">Rien reçu après quelques minutes ? Regardez les indésirables.</p>
      </main>
    );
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
        {signUp && (
          <label className="flex items-start gap-2 text-sm text-stone-700">
            <input name="terms" type="checkbox" className="mt-1" />
            <span>
              J&apos;accepte les{" "}
              <Link href="/cgu" target="_blank" className={ui.link}>conditions générales</Link> et j&apos;ai lu la{" "}
              <Link href="/confidentialite" target="_blank" className={ui.link}>politique de confidentialité</Link>.
            </span>
          </label>
        )}
        {error && <p role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
        <button type="submit" disabled={!ready || pending} className={ui.primary}>
          {pending ? "Un instant…" : signUp ? "Créer mon compte" : "Me connecter"}
        </button>
      </form>
      <p className="flex flex-col gap-2 text-sm text-stone-700">
        {!signUp && <Link href="/mot-de-passe-oublie" className={ui.link}>Mot de passe oublié ?</Link>}
        <span>
          {signUp ? "Déjà inscrit ? " : "Pas encore de compte ? "}
          <Link href={signUp ? "/connexion" : "/inscription"} className={ui.link}>
            {signUp ? "Se connecter" : "Créer un compte"}
          </Link>
        </span>
      </p>
    </main>
  );
}
