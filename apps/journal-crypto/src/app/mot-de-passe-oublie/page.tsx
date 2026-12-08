import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";

export const metadata: Metadata = { title: "Mot de passe oublié — Journal Crypto" };

export default function Page() {
  return <ForgotPasswordForm />;
}
