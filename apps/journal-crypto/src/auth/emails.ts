import { APP_NAME as APP } from "@/legal/config";
import type { Mail } from "@/lib/mail";



export function verificationEmail(to: string, url: string): Mail {
  return {
    to,
    subject: `Confirmez votre adresse — ${APP}`,
    text: `Bonjour,\n\nPour activer votre compte ${APP}, ouvrez ce lien (valable 24 heures) :\n\n${url}\n\nSi vous n'êtes pas à l'origine de cette inscription, ignorez ce message.`,
  };
}

export function resetPasswordEmail(to: string, url: string): Mail {
  return {
    to,
    subject: `Réinitialisez votre mot de passe — ${APP}`,
    text: `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n\n${url}\n\nSi vous n'avez rien demandé, ignorez ce message : votre mot de passe reste inchangé.`,
  };
}

export function existingAccountEmail(to: string, signInUrl: string): Mail {
  return {
    to,
    subject: `Vous avez déjà un compte — ${APP}`,
    text: `Bonjour,\n\nQuelqu'un vient de tenter de créer un compte ${APP} avec cette adresse, qui en possède déjà un.\n\nSi c'était vous, connectez-vous ici : ${signInUrl}\nMot de passe oublié ? Utilisez le lien prévu sur la page de connexion.\n\nSi ce n'était pas vous, aucune action n'est nécessaire.`,
  };
}
