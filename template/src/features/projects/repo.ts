// Accès aux données des projets. Chaque fonction exige l'identifiant de l'utilisateur
// et filtre dessus : il n'existe aucun moyen de lire ou de modifier le projet d'un autre.
import { and, desc, eq } from "drizzle-orm";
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

export async function createProject(db: Db, userId: string, input: ProjectInput): Promise<Project> {
  const [row] = await db.insert(projects).values({ userId, name: input.name }).returning(columns);
  return row;
}

/** Renvoie false si le projet n'existe pas ou appartient à quelqu'un d'autre. */
export async function deleteProject(db: Db, userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, userId)))
    .returning({ id: projects.id });
  return rows.length > 0;
}
