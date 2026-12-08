import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { requireUser } from "@/auth/session";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { formatAmount } from "@/features/invoices/format";
import { Reminder } from "@/features/invoices/Reminder";
import { reminder, SHORT_DELAY_DAYS } from "@/features/invoices/reminder";
import { getInvoice } from "@/features/invoices/repo";
import { daysLate, daysText, statusOf, today } from "@/features/invoices/status";

export const metadata: Metadata = { title: "Relancer — Suivi Factures" };

export default function Page({ params }: PageProps<"/app/factures/[id]/relance">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Relancer</h1>
        <Link href="/app" className={ui.link}>Retour à mes factures</Link>
      </header>
      <Suspense fallback={<p className="text-dim">Chargement…</p>}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}

async function Content({ params }: Pick<PageProps<"/app/factures/[id]/relance">, "params">) {
  const user = await requireUser();
  const id = z.uuid().safeParse((await params).id);
  // Inexistante ou appartenant à un autre : même réponse, on ne révèle pas lequel.
  const invoice = id.success ? await getInvoice(await getDb(), user.id, id.data) : null;
  if (!invoice) notFound();

  const day = today();
  if (statusOf(invoice, day) !== "retard") {
    return <p data-testid="pas-en-retard" className={ui.card}>Cette facture n&apos;est pas en retard : rien à relancer.</p>;
  }

  return (
    <>
      <p data-testid="rappel" className="text-dim">
        <span className="wrap-anywhere font-semibold text-fg">{invoice.client}</span> · facture <span className="wrap-anywhere">{invoice.number}</span> ·{" "}
        <span className="whitespace-nowrap">{formatAmount(invoice.amount)}</span> ·{" "}
        <span className="whitespace-nowrap text-alert">{daysText(daysLate(invoice.dueOn, day))} de retard</span>
      </p>
      <Reminder
        messages={{
          courtois: reminder("courtois", invoice, user.name, day),
          ferme: reminder("ferme", invoice, user.name, day),
        }}
        shortDelay={daysLate(invoice.dueOn, day) < SHORT_DELAY_DAYS}
      />
      <p className="text-sm text-dim">L&apos;app n&apos;envoie rien : collez l&apos;objet et le message dans votre propre messagerie.</p>
    </>
  );
}
