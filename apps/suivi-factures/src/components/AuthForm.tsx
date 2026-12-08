"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient, authErrorField, authErrorMessage } from "@/auth/client";
import { MAX_NAME, MAX_PASSWORD, MIN_PASSWORD } from "@/auth/policy";
import { TERMS_VERSION } from "@/legal/config";
import { ui } from "./ui";
import { useFieldError } from "./useFieldError";
import { useHydrated } from "./useHydrated";

export function AuthForm({ mode }: { mode: "inscription" | "connexion" }) {
  const router = useRouter();
  const ready = useHydrated();
  const [pending, setPending] = useState(false);
  const { message: error, messageId, fail, clear, unmark, mark } = useFieldError();
  const [sentTo, setSentTo] = useState("");
  const signUp = mode === "inscription";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();

    if (signUp && !name) return fail("Le nom est obligatoire.", "name");
    if (!email) return fail("L'adresse e-mail est obligatoire.", "email");
    if (signUp && password.length < MIN_PASSWORD) {
      return fail(`Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`, "password");
    }
    if (!password) return fail("Le mot de passe est obligatoire.", "password");
    if (signUp && data.get("terms") !== "on") return fail("Vous devez accepter les conditions générales.", "terms");

    setPending(true);
    clear();
    // `acceptedTerms` : la version des conditions affichées. Le serveur la contrôle puis écrit lui-même la preuve.
    const registration = { name, email, password, callbackURL: "/app", acceptedTerms: TERMS_VERSION };
    try {
      const result = signUp
        ? await authClient.signUp.email(registration)
        : await authClient.signIn.email({ email, password, callbackURL: "/app" });
      if (result.error) {
        fail(authErrorMessage(result.error), authErrorField(result.error));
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
      fail("Connexion au serveur impossible. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <main data-ready className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
        <h1 className="text-3xl">Vérifiez votre boîte</h1>
        <p data-testid="confirmation" className="break-words text-dim">
          Nous avons écrit à <strong>{sentTo}</strong>. Ouvrez le lien reçu pour activer votre compte.
        </p>
        <p className="text-sm text-dim">Rien reçu après quelques minutes ? Regardez les indésirables.</p>
      </main>
    );
  }

  return (
    <main data-ready={ready} className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl">{signUp ? "Créer un compte" : "Se connecter"}</h1>
      <form method="post" onSubmit={submit} onInput={unmark} noValidate className="grid gap-4">
        {signUp && (
          <label className={ui.label}>
            Nom
            <input name="name" {...mark("name")} className={ui.field} autoComplete="name" maxLength={MAX_NAME} />
          </label>
        )}
        <label className={ui.label}>
          Adresse e-mail
          <input name="email" type="email" {...mark("email")} className={ui.field} autoComplete="email" maxLength={254} />
        </label>
        <label className={ui.label}>
          Mot de passe
          <input name="password" type="password" {...mark("password")} className={ui.field} maxLength={MAX_PASSWORD}
            autoComplete={signUp ? "new-password" : "current-password"} />
          {signUp && <span className="text-dim">{MIN_PASSWORD} caractères au moins.</span>}
        </label>
        {signUp && (
          <label className="flex items-start gap-2 text-sm text-dim">
            <input name="terms" type="checkbox" {...mark("terms")} className="mt-1 aria-invalid:outline-2 aria-invalid:outline-offset-2 aria-invalid:outline-alert" />
            <span>
              J&apos;accepte les{" "}
              <Link href="/cgu" target="_blank" className={ui.link}>conditions générales</Link> et j&apos;ai lu la{" "}
              <Link href="/confidentialite" target="_blank" className={ui.link}>politique de confidentialité</Link>.
            </span>
          </label>
        )}
        {error && <p id={messageId} role="alert" data-testid="erreur" className={ui.error}>{error}</p>}
        <button type="submit" disabled={!ready || pending} className={ui.primary}>
          {pending ? "Un instant…" : signUp ? "Créer mon compte" : "Me connecter"}
        </button>
      </form>
      <p className="flex flex-col gap-2 text-sm text-dim">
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
