import { env } from "@/env";
import { outboxMailer } from "./outbox";
import { resendMailer } from "./resend";

export type Mail = { to: string; subject: string; text: string };

/** Tout envoi d'e-mail passe par cette interface : le reste du code ignore le fournisseur. */
export interface Mailer {
  send(mail: Mail): Promise<void>;
}

/** Resend si une clé est configurée ; sinon une boîte de test locale (développement et tests). */
export function getMailer(): Mailer {
  const { RESEND_API_KEY, MAIL_FROM } = env();
  return RESEND_API_KEY && MAIL_FROM ? resendMailer(RESEND_API_KEY, MAIL_FROM) : outboxMailer();
}
