import { headers } from "next/headers";
import { connection } from "next/server";
import { getAuth } from "@/auth/auth";
import { getDb } from "@/db";
import { buildExport } from "@/features/account/export";

/** Téléchargement de toutes les données de l'utilisateur connecté, et de lui seul. */
export async function GET() {
  // Toujours calculé à la requête : rien ici ne doit être pré-généré ni mis en cache.
  await connection();
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response(null, { status: 401 });

  const data = await buildExport(await getDb(), session.user.id);
  if (!data) return new Response(null, { status: 404 });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="mes-donnees.json"',
      "cache-control": "no-store",
    },
  });
}
