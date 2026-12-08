import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/auth/session";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { MISTAKE_LABELS } from "@/features/trades/input";
import { getSummary } from "@/features/trades/repo";
import { Result } from "@/features/trades/Result";

export const metadata: Metadata = { title: "Mon bilan — Journal Crypto" };

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Mon bilan</h1>
        <Link href="/app" className={ui.link}>Retour à mes trades</Link>
      </header>
      <Suspense fallback={<p className="text-stone-700">Chargement…</p>}>
        <Summary />
      </Suspense>
    </main>
  );
}

async function Summary() {
  const user = await requireUser();
  const summary = await getSummary(await getDb(), user.id);
  if (summary.count === 0) {
    return (
      <p className="text-stone-700">
        Notez au moins un trade pour voir votre bilan. <Link href="/app" className={ui.link}>Noter un trade</Link>
      </p>
    );
  }

  const figures = [
    { label: "Trades", testId: "nombre", value: <span className="font-semibold tabular-nums">{summary.count}</span> },
    { label: "Résultat total", testId: "total", value: <Result value={summary.total} /> },
    { label: "Taux de réussite", testId: "taux", value: <span className="font-semibold tabular-nums">{summary.winRate} %</span> },
    { label: "Gain moyen", testId: "gain-moyen", value: <Result value={summary.averageGain} /> },
    { label: "Perte moyenne", testId: "perte-moyenne", value: <Result value={summary.averageLoss} /> },
  ];

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {figures.map((figure) => (
          <div key={figure.testId} className="min-w-0 rounded border border-stone-200 bg-white p-3">
            <dt className="text-sm text-stone-700">{figure.label}</dt>
            <dd data-testid={figure.testId} className="break-all text-xl">{figure.value}</dd>
          </div>
        ))}
      </dl>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Ce que vos erreurs vous coûtent</h2>
        <table className="w-full border-y border-stone-200 text-left">
          <thead>
            <tr className="text-sm text-stone-700">
              <th scope="col" className="py-2 font-normal">Erreur</th>
              <th scope="col" className="py-2 pl-3 text-right font-normal">Trades</th>
              <th scope="col" className="py-2 pl-3 text-right font-normal">Résultat cumulé</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {summary.byMistake.map((row) => (
              <tr key={row.mistake} data-testid={`erreur-${row.mistake}`}>
                <th scope="row" className="py-2 font-normal">{MISTAKE_LABELS[row.mistake]}</th>
                <td className="py-2 pl-3 text-right tabular-nums">{row.count}</td>
                <td className="py-2 pl-3 text-right"><Result value={row.total} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="text-sm text-stone-700">Montants supposés dans une même monnaie, hors frais.</p>
    </>
  );
}
