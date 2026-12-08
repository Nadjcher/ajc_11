"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

/** Champ (`name`) à marquer pour une erreur renvoyée par le serveur, quand elle en désigne un seul. */
export function authErrorField(error: { code?: string } | null | undefined): string {
  switch (error?.code) {
    case "INVALID_EMAIL":
      return "email";
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
    case "INVALID_PASSWORD":
    case "PASSWORD_REQUIRED":
      return "password";
    case "TERMS_NOT_ACCEPTED":
      return "terms";
    default:
      // « E-mail ou mot de passe incorrect » ne désigne volontairement aucun des deux.
      return "";
  }
}

/** Message affiché pour une erreur d'authentification, sans révéler si un compte existe. */
export function authErrorMessage(error: { status?: number; code?: string } | null | undefined): string {
  if (!error) return "";
  if (error.status === 429) return "Trop de tentatives. Réessayez dans quelques instants.";
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "E-mail ou mot de passe incorrect.";
    case "PASSWORD_TOO_SHORT":
      return "Le mot de passe est trop court.";
    case "PASSWORD_TOO_LONG":
      return "Le mot de passe est trop long.";
    case "INVALID_EMAIL":
      return "L'adresse e-mail n'est pas valide.";
    case "EMAIL_NOT_VERIFIED":
      return "Confirmez d'abord votre adresse : nous venons de vous renvoyer le lien par e-mail.";
    case "TERMS_NOT_ACCEPTED":
      return "Vous devez accepter les conditions générales.";
    case "INVALID_PASSWORD":
    case "PASSWORD_REQUIRED":
      return "Mot de passe incorrect.";
    case "DELETE_BLOCKED":
      return "Nous n'avons pas pu résilier votre abonnement : votre compte n'a pas été supprimé. Réessayez dans quelques minutes.";
    case "INVALID_TOKEN":
      return "Ce lien n'est plus valable. Demandez-en un nouveau.";
    default:
      return "Une erreur est survenue. Réessayez.";
  }
}
