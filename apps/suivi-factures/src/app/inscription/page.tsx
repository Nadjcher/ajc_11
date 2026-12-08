import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/auth/RedirectIfSignedIn";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Créer un compte — Suivi Factures",
  description: "Suivez l'encaissement de vos factures. Gratuit jusqu'à 10 factures, sans carte bancaire." };

export default function Page() {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <AuthForm mode="inscription" />
    </>
  );
}
