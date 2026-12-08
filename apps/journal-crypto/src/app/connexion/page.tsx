import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/auth/RedirectIfSignedIn";
import { AuthForm } from "@/components/AuthForm";
import { ResetNotice } from "@/components/ResetNotice";

export const metadata: Metadata = { title: "Se connecter — Journal Crypto", description: "Accédez à votre journal de trading crypto." };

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
