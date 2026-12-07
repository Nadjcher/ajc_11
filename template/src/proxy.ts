import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Premier filtre, rapide : sans cookie de session, l'espace renvoie tout de suite à la connexion.
 * Ce n'est pas le contrôle de sécurité : la présence d'un cookie ne prouve rien.
 * La vérification réelle est `requireUser()`, appelée par chaque page et chaque action.
 */
export function proxy(request: NextRequest) {
  // Seulement les navigations : une action serveur (POST) doit atteindre requireUser(),
  // qui sait renvoyer à la connexion dans le format attendu par le navigateur.
  if (request.method === "GET" && !getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/connexion", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*"] };
