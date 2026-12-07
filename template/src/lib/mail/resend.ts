import type { Mailer } from "./index";

const ENDPOINT = "https://api.resend.com/emails";

/** Envoi par l'API HTTP de Resend. `fetchImpl` est remplaçable pour les tests. */
export function resendMailer(apiKey: string, from: string, fetchImpl: typeof fetch = fetch): Mailer {
  return {
    async send({ to, subject, text }) {
      const response = await fetchImpl(ENDPOINT, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ from, to, subject, text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        // Le corps de la réponse peut citer l'adresse du destinataire : on ne remonte que le code.
        throw new Error(`Envoi d'e-mail refusé par le fournisseur (HTTP ${response.status})`);
      }
    },
  };
}
