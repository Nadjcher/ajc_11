import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";

export const metadata: Metadata = { title: "Mot de passe oublié — Journal Crypto", robots: { index: false } };

export default function Page() {
  return <ForgotPasswordForm />;
}
