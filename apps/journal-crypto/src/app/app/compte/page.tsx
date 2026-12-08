import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/auth/session";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { DeleteAccount } from "@/features/account/DeleteAccount";
import { buildExport } from "@/features/account/export";
import { listOpenSubscriptionIds } from "@/features/billing/repo";
import { APP_NAME } from "@/legal/config";

export const metadata: Metadata = { title: `Mon compte — ${APP_NAME}`, robots: { index: false } };

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Mon compte</h1>
        <Link href="/app" className={ui.link}>Retour à mon espace</Link>
      </header>
      <Suspense fallback={<p className="text-stone-700">Chargement…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const card = "grid gap-3 rounded border border-stone-200 bg-white p-4";

async function Account() {
  const user = await requireUser();
  const db = await getDb();
  const [data, open] = await Promise.all([buildExport(db, user.id), listOpenSubscriptionIds(db, user.id)]);
  const account = data?.account;

  return (
    <>
      <section className={card}>
        <h2 className="text-lg font-semibold">Mes informations</h2>
        <dl className="grid gap-1 text-stone-700">
          <div><dt className="inline">Nom : </dt><dd className="inline break-words">{user.name}</dd></div>
          <div><dt className="inline">Adresse e-mail : </dt><dd data-testid="email" className="inline break-all">{user.email}</dd></div>
          {account?.termsAcceptedAt && (
            <div>
              <dt className="inline">Conditions générales : </dt>
              <dd data-testid="conditions" className="inline">
                version {account.termsVersion}, acceptées le {date.format(account.termsAcceptedAt)}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">Mes données</h2>
        <p className="text-stone-700">Téléchargez tout ce que le service conserve sur vous, dans un fichier réutilisable (JSON).</p>
        {/* Lien classique et non navigation interne : c'est un téléchargement. */}
        <a href="/app/compte/export" download className={`${ui.secondary} justify-self-start`}>Télécharger mes données</a>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">Supprimer mon compte</h2>
        <DeleteAccount subscribed={open.length > 0} />
      </section>
    </>
  );
}
