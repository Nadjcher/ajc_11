import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/auth/RedirectIfSignedIn";
import { AuthForm } from "@/components/AuthForm";
import { ResetNotice } from "@/components/ResetNotice";

export const metadata: Metadata = { title: "Se connecter — Suivi Factures", description: "Accédez au suivi de vos factures." };

export default function Page() {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <Suspense fallback={null}>
        <ResetNotice />
      </Suspense>
      <AuthForm mode="connexion" />
    </>
  );
}
