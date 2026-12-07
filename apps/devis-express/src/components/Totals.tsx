import { formatEuro, totals, type Quote } from "@/lib/quote";

export function Totals({ quote }: { quote: Quote }) {
  const t = totals(quote);
  return (
    <dl className="ml-auto grid w-full max-w-xs grid-cols-2 gap-y-1 text-right">
      <dt className="text-left text-stone-600">Total HT</dt>
      <dd data-testid="total-ht">{formatEuro(t.ht)}</dd>
      <dt className="text-left text-stone-600">TVA</dt>
      <dd data-testid="total-tva">{formatEuro(t.vat)}</dd>
      <dt className="text-left font-semibold">Total TTC</dt>
      <dd data-testid="total-ttc" className="font-semibold">{formatEuro(t.ttc)}</dd>
    </dl>
  );
}
