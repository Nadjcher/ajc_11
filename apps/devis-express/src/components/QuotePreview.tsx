"use client";

import Link from "next/link";
import { formatEuro, formatQuantity, lineTotal, VAT_RATES } from "@/lib/quote";
import { useHydrated, useQuote } from "@/lib/store";
import { Totals } from "./Totals";

export function QuotePreview() {
  const quote = useQuote();
  const ready = useHydrated();

  if (!ready) return <main data-ready={false} className="p-4 text-stone-600">Chargement…</main>;

  if (quote.lines.length === 0) {
    return (
      <main data-ready className="mx-auto flex max-w-2xl flex-col gap-4 p-4">
        <p>Ce devis est vide.</p>
        <Link href="/" className="underline">Ajouter des lignes</Link>
      </main>
    );
  }

  const vat = VAT_RATES.find((r) => r.value === quote.vatRate)?.label;
  return (
    <main data-ready className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      <nav className="flex justify-between gap-4 print:hidden">
        <Link href="/" className="underline">Modifier</Link>
        <button type="button" onClick={() => window.print()} className="rounded bg-stone-900 px-4 py-2 font-semibold text-white">
          Imprimer
        </button>
      </nav>
      <header>
        <h1 className="text-2xl font-bold">Devis {quote.number && <span data-testid="numero">n° {quote.number}</span>}</h1>
        {quote.client && <p data-testid="client" className="break-words">Client : {quote.client}</p>}
      </header>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-stone-300 text-sm text-stone-600">
              <th className="py-2 font-normal">Désignation</th>
              <th className="py-2 text-right font-normal">Qté</th>
              <th className="py-2 text-right font-normal">PU HT</th>
              <th className="py-2 text-right font-normal">Total HT</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((line) => (
              <tr key={line.id} data-testid="ligne" className="border-b border-stone-200 align-top">
                <td className="break-words py-2 pr-2">{line.label}</td>
                <td className="py-2 text-right whitespace-nowrap">{formatQuantity(line.quantity)}</td>
                <td className="py-2 pl-2 text-right whitespace-nowrap">{formatEuro(line.unitPrice)}</td>
                <td className="py-2 pl-2 text-right whitespace-nowrap">{formatEuro(lineTotal(line))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-right text-sm text-stone-600">TVA appliquée : {vat}</p>
      <Totals quote={quote} />
    </main>
  );
}
