import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/auth/session";
import { SignOutButton } from "@/components/SignOutButton";
import { ui } from "@/components/ui";
import { getDb } from "@/db";
import { createInvoiceAction } from "@/features/invoices/actions";
import { DeleteInvoice } from "@/features/invoices/DeleteInvoice";
import { formatAmount, formatDay } from "@/features/invoices/format";
import { InvoiceForm } from "@/features/invoices/InvoiceForm";
import { MarkPaid } from "@/features/invoices/MarkPaid";
import { getTotals, listInvoices } from "@/features/invoices/repo";
import { daysLate, daysText, STATUS_LABELS, STATUSES, statusOf, today, type Status } from "@/features/invoices/status";

export const metadata: Metadata = { title: "Mes factures — Suivi Factures" };

export default function AppHome({ searchParams }: PageProps<"/app">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <Suspense fallback={<p className="text-dim">Chargement…</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const FILTERS: { value: Status | null; label: string }[] = [
  { value: null, label: "Toutes" },
  { value: "attente", label: "En attente" },
  { value: "retard", label: "En retard" },
  { value: "encaissee", label: "Encaissées" },
];

const statusColors: Record<Status, string> = { attente: "border-warn/60 text-warn", retard: "border-alert/60 text-alert", encaissee: "border-ok/60 text-ok" };

async function Dashboard({ searchParams }: Pick<PageProps<"/app">, "searchParams">) {
  const user = await requireUser();
  const asked = (await searchParams).statut;
  // Une valeur inconnue affiche toutes les factures.
  const filter = STATUSES.find((status) => status === asked) ?? null;
  const day = today();
  const db = await getDb();
  const [all, totals] = await Promise.all([listInvoices(db, user.id), getTotals(db, user.id, day)]);
  const invoices = all.map((invoice) => ({ ...invoice, status: statusOf(invoice, day) })).filter((invoice) => !filter || invoice.status === filter);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 break-words text-3xl">
          Bonjour <span data-testid="nom">{user.name}</span>
        </h1>
        <nav className="flex flex-wrap items-center gap-3">
          <Link href="/app/abonnement" className={ui.link}>Abonnement</Link>
          <Link href="/app/compte" className={ui.link}>Mon compte</Link>
          <SignOutButton />
        </nav>
      </header>

      <section aria-label="Totaux" className="grid gap-4 sm:grid-cols-2">
        <div className={`${ui.card} grid gap-1`}>
          <p className={ui.eyebrow}>En attente</p>
          <p data-testid="total-attente" className="font-display text-3xl tabular-nums">{formatAmount(totals.pending)}</p>
          <p className="text-sm text-dim">Factures dont l&apos;échéance n&apos;est pas dépassée.</p>
        </div>
        <div className={`${ui.card} grid gap-1`}>
          <p className={ui.eyebrow}>En retard</p>
          <p data-testid="total-retard" className={`font-display text-3xl tabular-nums ${/[1-9]/.test(totals.late) ? "text-alert" : ""}`}>{formatAmount(totals.late)}</p>
          <p className="text-sm text-dim">Factures échues et non encaissées.</p>
        </div>
      </section>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Enregistrer une facture</h2>
        <InvoiceForm action={createInvoiceAction} submitLabel="Ajouter" today={day} />
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Mes factures</h2>
        <nav aria-label="Filtrer par statut" className="flex flex-wrap gap-2">
          {FILTERS.map(({ value, label }) => (
            <Link
              key={label}
              href={value ? `/app?statut=${value}` : "/app"}
              aria-current={filter === value ? "page" : undefined}
              className={`${ui.secondary} aria-[current=page]:border-pulse aria-[current=page]:text-pulse`}
            >
              {label}
            </Link>
          ))}
        </nav>
        {invoices.length === 0 ? (
          <p data-testid="vide" className="text-dim">
            {all.length === 0 ? "Aucune facture pour l'instant. Enregistrez la première ci-dessus." : "Aucune facture dans ce statut."}
          </p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {invoices.map((invoice) => {
              const label = `la facture ${invoice.number}`;
              return (
                <li key={invoice.id} data-testid="facture" className="grid gap-3 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <p className="wrap-anywhere font-semibold">{invoice.client}</p>
                      <p className="wrap-anywhere text-sm text-dim">
                        <span data-testid="numero">{invoice.number}</span>
                        <span className="whitespace-nowrap"> · échéance {formatDay(invoice.dueOn)}</span>
                        {invoice.paidOn && <span className="whitespace-nowrap"> · payée le {formatDay(invoice.paidOn)}</span>}
                      </p>
                    </div>
                    <p data-testid="montant" className="font-semibold tabular-nums">{formatAmount(invoice.amount)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span data-testid="statut" className={`rounded-full border px-3 py-0.5 text-sm ${statusColors[invoice.status]}`}>
                      {STATUS_LABELS[invoice.status]}
                    </span>
                    {invoice.status === "retard" && (
                      <span data-testid="retard" className="text-sm text-alert">{daysText(daysLate(invoice.dueOn, day))} de retard</span>
                    )}
                  </div>
                  {/* Sur un écran étroit, les actions passent à la ligne au lieu d'écraser la facture. */}
                  <div className="flex flex-wrap items-center gap-2">
                    {invoice.status === "retard" && (
                      <Link href={`/app/factures/${invoice.id}/relance`} className={ui.secondary} aria-label={`Relancer ${label}`}>Relancer</Link>
                    )}
                    {invoice.status !== "encaissee" && <MarkPaid id={invoice.id} label={label} today={day} />}
                    <Link href={`/app/factures/${invoice.id}`} className={ui.secondary} aria-label={`Modifier ${label}`}>Modifier</Link>
                    <DeleteInvoice id={invoice.id} label={label} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
