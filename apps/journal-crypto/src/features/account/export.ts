import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { user } from "@/db/auth-schema";
import { USER_DATA } from "./data";

export type AccountExport = {
  exportedAt: string;
  account: { id: string; name: string; email: string; emailVerified: boolean; createdAt: Date; termsVersion: string | null; termsAcceptedAt: Date | null };
  data: Record<string, unknown>;
};

/** Toutes les données de l'utilisateur, et de lui seul, dans un format lisible par une machine. */
export async function buildExport(db: Db, userId: string, now = new Date()): Promise<AccountExport | null> {
  const [account] = await db
    .select({ id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified, createdAt: user.createdAt, termsVersion: user.termsVersion, termsAcceptedAt: user.termsAcceptedAt })
    .from(user)
    .where(eq(user.id, userId));
  if (!account) return null;

  const data: Record<string, unknown> = {};
  for (const [table, entry] of Object.entries(USER_DATA)) {
    if (typeof entry === "function") data[table] = await entry(db, userId);
  }
  return { exportedAt: now.toISOString(), account, data };
}
