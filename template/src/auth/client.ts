"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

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
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "Impossible de créer un compte avec cette adresse.";
    default:
      return "Une erreur est survenue. Réessayez.";
  }
}
