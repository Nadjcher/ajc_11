import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/auth/session";
import { SignOutButton } from "@/components/SignOutButton";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { deleteProjectAction } from "@/features/projects/actions";
import { ProjectForm } from "@/features/projects/ProjectForm";
import { listProjects } from "@/features/projects/repo";

export const metadata: Metadata = { title: "Mon espace — Mon SaaS" };

export default function AppHome() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <Suspense fallback={<p className="text-stone-700">Chargement…</p>}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

async function Dashboard() {
  const user = await requireUser();
  const projects = await listProjects(await getDb(), user.id);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 break-words text-2xl font-bold">
          Bonjour <span data-testid="nom">{user.name}</span>
        </h1>
        <nav className="flex items-center gap-3">
          <Link href="/app/abonnement" className={ui.link}>Abonnement</Link>
          <Link href="/app/compte" className={ui.link}>Mon compte</Link>
          <SignOutButton />
        </nav>
      </header>

      <ProjectForm />

      {projects.length === 0 ? (
        <p className="text-stone-700">Aucun projet pour l&apos;instant.</p>
      ) : (
        <ul className="divide-y divide-stone-200 border-y border-stone-200">
          {projects.map((project) => (
            <li key={project.id} data-testid="projet" className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1 break-words">{project.name}</span>
              <form action={deleteProjectAction}>
                <input type="hidden" name="id" value={project.id} />
                <button type="submit" className={ui.secondary} aria-label={`Supprimer ${project.name}`}>
                  Supprimer
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
