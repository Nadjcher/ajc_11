import { redirect } from "next/navigation";
import { getSession } from "./session";

/** À placer dans un <Suspense> sur les pages de connexion et d'inscription. */
export async function RedirectIfSignedIn() {
  if (await getSession()) redirect("/app");
  return null;
}
