import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/auth/session";
import { SignOutButton } from "@/components/SignOutButton";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { createTradeAction } from "@/features/trades/actions";
import { DeleteTrade } from "@/features/trades/DeleteTrade";
import { formatDay } from "@/features/trades/format";
import { MISTAKE_LABELS } from "@/features/trades/input";
import { listTrades } from "@/features/trades/repo";
import { Result } from "@/features/trades/Result";
import { TradeForm } from "@/features/trades/TradeForm";

export const metadata: Metadata = { title: "Mes trades — Journal Crypto" };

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
  const trades = await listTrades(await getDb(), user.id);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 break-words text-2xl font-bold">
          Bonjour <span data-testid="nom">{user.name}</span>
        </h1>
        <nav className="flex flex-wrap items-center gap-3">
          <Link href="/app/bilan" className={ui.link}>Bilan</Link>
          <Link href="/app/abonnement" className={ui.link}>Abonnement</Link>
          <Link href="/app/compte" className={ui.link}>Mon compte</Link>
          <SignOutButton />
        </nav>
      </header>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Noter un trade</h2>
        <TradeForm action={createTradeAction} submitLabel="Ajouter" />
      </section>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Mes trades</h2>
        {trades.length === 0 ? (
          <p className="text-stone-700">Aucun trade pour l&apos;instant. Notez le premier ci-dessus.</p>
        ) : (
          <ul className="divide-y divide-stone-200 border-y border-stone-200">
            {trades.map((trade) => (
              <li key={trade.id} data-testid="trade" className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                <div className="min-w-[60%] flex-1">
                  <p>
                    {/* Seule une paire très longue peut être coupée ; le sens et la date restent entiers. */}
                    <span className="break-all font-semibold">{trade.pair}</span>{" "}
                    <span className="whitespace-nowrap text-stone-700">
                      · <span data-testid="sens">{trade.side === "achat" ? "Achat" : "Vente"}</span> · {formatDay(trade.tradedOn)}
                    </span>
                  </p>
                  {trade.mistake !== "aucune" && (
                    <p data-testid="trade-erreur" className="text-sm text-stone-700">Erreur : {MISTAKE_LABELS[trade.mistake]}</p>
                  )}
                </div>
                <Result value={trade.result} testId="resultat" />
                {/* Sur un écran étroit, les actions passent sous le trade au lieu de l'écraser. */}
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <Link href={`/app/trades/${trade.id}`} className={ui.secondary} aria-label={`Modifier ${trade.pair}`}>Modifier</Link>
                  <DeleteTrade id={trade.id} label={trade.pair} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
