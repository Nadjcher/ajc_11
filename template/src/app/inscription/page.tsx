import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/auth/RedirectIfSignedIn";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Créer un compte — Mon SaaS" };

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
