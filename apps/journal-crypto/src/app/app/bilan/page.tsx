import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/auth/session";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { MISTAKE_LABELS } from "@/features/trades/input";
import { formatRatio } from "@/features/trades/format";
import { getSummary } from "@/features/trades/repo";
import { Result } from "@/features/trades/Result";

export const metadata: Metadata = { title: "Mon bilan — Journal Crypto" };

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Mon bilan</h1>
        <Link href="/app" className={ui.link}>Retour à mes trades</Link>
      </header>
      <Suspense fallback={<p className="text-dim">Chargement…</p>}>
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
      <p className="text-dim">
        Notez au moins un trade pour voir votre bilan. <Link href="/app" className={ui.link}>Noter un trade</Link>
      </p>
    );
  }

  // Sans trade gagnant (ou perdant), la moyenne n'existe pas : un tiret, pas `0,00`.
  const none = <span className="font-semibold tabular-nums">—</span>;
  const figures = [
    { label: "Trades", testId: "nombre", value: <span className="font-semibold tabular-nums">{summary.count}</span> },
    { label: "Résultat total", testId: "total", value: <Result value={summary.total} /> },
    { label: "Taux de réussite", testId: "taux", value: <span className="font-semibold tabular-nums">{summary.winRate} %</span> },
    { label: "Gain moyen", testId: "gain-moyen", value: summary.averageGain === null ? none : <Result value={summary.averageGain} /> },
    { label: "Perte moyenne", testId: "perte-moyenne", value: summary.averageLoss === null ? none : <Result value={summary.averageLoss} /> },
    { label: "Rapport gain/perte", testId: "rapport", value: <span className="font-semibold tabular-nums">{formatRatio(summary.ratio)}</span> },
  ];

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {figures.map((figure) => (
          <div key={figure.testId} className="min-w-0 rounded-2xl border border-white/5 bg-panel p-4 shadow-panel">
            <dt className="text-sm text-dim">{figure.label}</dt>
            <dd data-testid={figure.testId} className="text-xl">{figure.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-dim">Rapport gain/perte : gain moyen divisé par perte moyenne.</p>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Résultat de vos trades, par erreur notée</h2>
        <table className="w-full border-y border-line text-left">
          <thead>
            <tr className="text-sm text-dim">
              <th scope="col" className="py-2 font-normal">Erreur</th>
              <th scope="col" className="py-2 pl-3 text-right font-normal">Trades</th>
              <th scope="col" className="py-2 pl-3 text-right font-normal">Résultat cumulé</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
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

      <p className="text-sm text-dim">Montants supposés dans une même monnaie, frais déduits quand vous les avez saisis.</p>
    </>
  );
}
