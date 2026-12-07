import type { Mail, Mailer } from "./index";

const LIMIT = 500;
const holder = ((globalThis as { __outbox?: { mails: Mail[] } }).__outbox ??= { mails: [] });

/** Boîte de test : garde les e-mails en mémoire au lieu de les envoyer. */
export function outboxMailer(): Mailer {
  return {
    async send(mail) {
      holder.mails.push(mail);
      if (holder.mails.length > LIMIT) holder.mails.splice(0, holder.mails.length - LIMIT);
    },
  };
}

/** E-mails reçus par cette adresse, du plus ancien au plus récent. */
export function readOutbox(to: string): Mail[] {
  const address = to.trim().toLowerCase();
  return holder.mails.filter((m) => m.to.toLowerCase() === address);
}

export function clearOutbox() {
  holder.mails.length = 0;
}
