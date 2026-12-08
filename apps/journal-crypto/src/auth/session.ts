import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";

/** Session de la requête en cours, lue une seule fois par rendu. */
export const getSession = cache(async () => {
  // Lire la requête d'abord : c'est ce qui exclut ce rendu de la partie statique.
  const requestHeaders = await headers();
  const auth = await getAuth();
  return auth.api.getSession({ headers: requestHeaders });
});

/**
 * À appeler en tête de toute page, action ou route réservée aux connectés.
 * C'est ce contrôle qui protège les données, pas l'affichage.
 */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/connexion");
  return session.user;
}
