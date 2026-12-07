// Accès aux données des projets. Chaque fonction exige l'identifiant de l'utilisateur
// et filtre dessus : il n'existe aucun moyen de lire ou de modifier le projet d'un autre.
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import type { ProjectInput } from "./input";
import { projects } from "./table";

const columns = { id: projects.id, name: projects.name, createdAt: projects.createdAt };

export type Project = { id: string; name: string; createdAt: Date };

export function listProjects(db: Db, userId: string): Promise<Project[]> {
  return db
    .select(columns)
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.position));
}

/**
 * Crée un projet. Avec `limit`, renvoie "limite" si l'utilisateur en a déjà autant.
 * Le compte et l'insertion sont sérialisés par utilisateur : deux requêtes simultanées ne dépassent pas la limite.
 */
export function createProject(db: Db, userId: string, input: ProjectInput, limit?: number): Promise<Project | "limite"> {
  return db.transaction(async (tx) => {
    if (limit !== undefined) {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
      const [{ total }] = await tx.select({ total: count() }).from(projects).where(eq(projects.userId, userId));
      if (total >= limit) return "limite";
    }
    const [row] = await tx.insert(projects).values({ userId, name: input.name }).returning(columns);
    return row;
  });
}

/** Renvoie false si le projet n'existe pas ou appartient à quelqu'un d'autre. */
export async function deleteProject(db: Db, userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, userId)))
    .returning({ id: projects.id });
  return rows.length > 0;
}
