import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { requireUser } from "@/auth/session";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { FreshOnShow } from "@/components/FreshOnShow";
import { updateInvoiceAction } from "@/features/invoices/actions";
import { amountField } from "@/features/invoices/format";
import { InvoiceForm } from "@/features/invoices/InvoiceForm";
import { getInvoice } from "@/features/invoices/repo";
import { today } from "@/features/invoices/status";

export const metadata: Metadata = { title: "Modifier une facture — Suivi Factures" };

export default function Page({ params }: PageProps<"/app/factures/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Modifier une facture</h1>
        <Link href="/app" className={ui.link}>Retour à mes factures</Link>
      </header>
      <Suspense fallback={<p className="text-dim">Chargement…</p>}>
        <Editor params={params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Pick<PageProps<"/app/factures/[id]">, "params">) {
  const user = await requireUser();
  const id = z.uuid().safeParse((await params).id);
  // Inexistante ou appartenant à un autre : même réponse, on ne révèle pas lequel.
  const invoice = id.success ? await getInvoice(await getDb(), user.id, id.data) : null;
  if (!invoice) notFound();

  return (
    // Une saisie abandonnée ne revient pas à la visite suivante.
    <FreshOnShow>
    <InvoiceForm
      // Une facture modifiée ailleurs repart d'un formulaire neuf, pas de la saisie d'une visite précédente.
      key={JSON.stringify(invoice)}
      action={updateInvoiceAction}
      submitLabel="Enregistrer"
      today={today()}
      id={invoice.id}
      cancelHref="/app"
      initial={{
        client: invoice.client,
        number: invoice.number,
        amount: amountField(invoice.amount),
        issuedOn: invoice.issuedOn,
        dueOn: invoice.dueOn,
        paidOn: invoice.paidOn ?? "",
      }}
    />
    </FreshOnShow>
  );
}
