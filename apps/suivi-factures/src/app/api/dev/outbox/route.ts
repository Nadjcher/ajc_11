import { connection } from "next/server";
import { devToolsEnabled } from "@/env";
import { readOutbox } from "@/lib/mail/outbox";

/** Outil de test : lit les e-mails que l'app aurait envoyés. Introuvable hors développement et tests. */
export async function GET(request: Request) {
  await connection();
  if (!devToolsEnabled()) return new Response(null, { status: 404 });
  const to = new URL(request.url).searchParams.get("to") ?? "";
  return Response.json(readOutbox(to));
}
