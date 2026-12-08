import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { requireUser } from "@/auth/session";
import { FreshOnShow } from "@/components/FreshOnShow";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { updateTradeAction } from "@/features/trades/actions";
import { formatDecimal } from "@/features/trades/format";
import { getTrade } from "@/features/trades/repo";
import { TradeForm } from "@/features/trades/TradeForm";

export const metadata: Metadata = {
  title: "Modifier un trade — Journal Crypto",
};

export default function Page({ params }: PageProps<"/app/trades/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Modifier un trade</h1>
        <Link href="/app" className={ui.link}>
          Retour à mes trades
        </Link>
      </header>
      <Suspense fallback={<p className="text-dim">Chargement…</p>}>
        <Editor params={params} />
      </Suspense>
    </main>
  );
}

async function Editor({
  params,
}: Pick<PageProps<"/app/trades/[id]">, "params">) {
  const user = await requireUser();
  const id = z.uuid().safeParse((await params).id);
  // Inexistant ou appartenant à un autre : même réponse, on ne révèle pas lequel.
  const trade = id.success
    ? await getTrade(await getDb(), user.id, id.data)
    : null;
  if (!trade) notFound();

  return (
    <FreshOnShow>
      <TradeForm
        // Un trade modifié ailleurs repart d'un formulaire neuf, pas de la saisie d'une visite précédente.
        key={JSON.stringify(trade)}
        action={updateTradeAction}
        submitLabel="Enregistrer"
        id={trade.id}
        cancelHref="/app"
        initial={{
          pair: trade.pair,
          side: trade.side,
          entryPrice: formatDecimal(trade.entryPrice),
          exitPrice: formatDecimal(trade.exitPrice),
          quantity: formatDecimal(trade.quantity),
          // Des frais à zéro se montrent comme un champ vide : c'est ainsi qu'ils ont été saisis.
          fees: /[1-9]/.test(trade.fees) ? formatDecimal(trade.fees) : "",
          tradedOn: trade.tradedOn,
          reason: trade.reason,
          mistake: trade.mistake,
        }}
      />
    </FreshOnShow>
  );
}
