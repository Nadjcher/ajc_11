import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

// Le jeton de l'URL ne doit pas partir vers un autre site dans l'en-tête Referer.
export const metadata: Metadata = { title: "Nouveau mot de passe — Journal Crypto", referrer: "no-referrer", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<main className="p-6 text-stone-700">Chargement…</main>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
