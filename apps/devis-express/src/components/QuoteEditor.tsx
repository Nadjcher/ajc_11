"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { formatEuro, formatQuantity, lineTotal, MAX_LABEL, validateLine, VAT_RATES } from "@/lib/quote";
import { saveQuote, useHydrated, useQuote } from "@/lib/store";
import { Totals } from "./Totals";

const field = "w-full rounded border border-stone-300 bg-white px-3 py-2 text-base";

export function QuoteEditor() {
  const quote = useQuote();
  const ready = useHydrated();
  const [error, setError] = useState<string | null>(null);
  const lastAdd = useRef(Number.NEGATIVE_INFINITY);

  function addLine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    // Second envoi d'un double clic : il arrive sur le formulaire tout juste vidé.
    // On l'ignore au lieu d'afficher une fausse erreur ; une vraie saisie, elle, est toujours traitée.
    const empty = [...data.values()].every((v) => String(v).trim() === "");
    if (empty && event.timeStamp - lastAdd.current < 500) return;
    const result = validateLine({
      label: String(data.get("label") ?? ""),
      quantity: String(data.get("quantity") ?? ""),
      unitPrice: String(data.get("unitPrice") ?? ""),
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    lastAdd.current = event.timeStamp;
    saveQuote({ ...quote, lines: [...quote.lines, { id: crypto.randomUUID(), ...result.line }] });
    form.reset();
    form.querySelector<HTMLInputElement>("[name=label]")?.focus();
  }

  return (
    <main data-ready={ready} className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-bold">Devis Express</h1>
        <Link href="/apercu" className="underline">Aperçu</Link>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="text-sm text-stone-600">Client</span>
          <input className={field} value={quote.client} maxLength={MAX_LABEL} disabled={!ready}
            onChange={(e) => saveQuote({ ...quote, client: e.target.value })} />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-stone-600">Numéro de devis</span>
          <input className={field} value={quote.number} maxLength={40} disabled={!ready}
            onChange={(e) => saveQuote({ ...quote, number: e.target.value })} />
        </label>
      </section>

      <form onSubmit={addLine} noValidate className="grid gap-3 rounded border border-stone-200 bg-stone-50 p-3 sm:grid-cols-[1fr_6rem_8rem_auto] sm:items-end">
        <label className="grid gap-1">
          <span className="text-sm text-stone-600">Désignation</span>
          <input name="label" className={field} maxLength={MAX_LABEL} autoComplete="off" />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-stone-600">Quantité</span>
          <input name="quantity" className={field} inputMode="decimal" autoComplete="off" />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-stone-600">Prix unitaire HT</span>
          <input name="unitPrice" className={field} inputMode="decimal" autoComplete="off" />
        </label>
        <button type="submit" disabled={!ready} className="rounded bg-stone-900 px-4 py-2 font-semibold text-white disabled:opacity-50">
          Ajouter
        </button>
        {error && <p role="alert" data-testid="erreur" className="text-red-700 sm:col-span-4">{error}</p>}
      </form>

      {quote.lines.length === 0 ? (
        <p className="text-stone-600">Aucune ligne pour l&apos;instant.</p>
      ) : (
        <ul className="divide-y divide-stone-200 border-y border-stone-200">
          {quote.lines.map((line) => (
            <li key={line.id} data-testid="ligne" className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="break-words">{line.label}</p>
                <p className="text-sm text-stone-600">
                  {formatQuantity(line.quantity)} × {formatEuro(line.unitPrice)}
                </p>
              </div>
              <span data-testid="total-ligne" className="whitespace-nowrap">{formatEuro(lineTotal(line))}</span>
              <button type="button" aria-label={`Supprimer ${line.label}`}
                className="rounded border border-stone-300 px-3 py-2 text-sm"
                onClick={() => saveQuote({ ...quote, lines: quote.lines.filter((l) => l.id !== line.id) })}>
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      )}

      <label className="flex items-center justify-end gap-2">
        <span className="text-stone-600">TVA</span>
        <select className="rounded border border-stone-300 bg-white px-3 py-2" value={quote.vatRate} disabled={!ready}
          onChange={(e) => saveQuote({ ...quote, vatRate: Number(e.target.value) })}>
          {VAT_RATES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </label>

      <Totals quote={quote} />
    </main>
  );
}
