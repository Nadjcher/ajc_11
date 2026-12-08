import { connection } from "next/server";
import { checkDb, getDb } from "@/db";
import { logger } from "@/lib/logger";

export async function GET() {
  // Toujours calculé à la requête, jamais mis en cache.
  await connection();
  try {
    await checkDb(await getDb());
    return Response.json({ status: "ok" });
  } catch (error) {
    logger.error("health", { error });
    return Response.json({ status: "indisponible" }, { status: 503 });
  }
}
