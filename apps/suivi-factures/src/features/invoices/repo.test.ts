import { beforeAll, describe, expect, test } from "vitest";
import { createLocalDb, type Db } from "@/db";
import { user } from "@/db/schema";
import { amountField, formatAmount, formatDay, formatLongDay } from "./format";
import { invoiceInput, paymentInput, type InvoiceInput } from "./input";
import { reminder } from "./reminder";
import { createInvoice, deleteInvoice, getInvoice, getTotals, listInvoices, markPaid, updateInvoice, type Invoice } from "./repo";
import { addDays, daysLate, daysText, statusOf, today } from "./status";

let db: Db;
let n = 0;
/** Un utilisateur neuf par test : les totaux ne se mélangent pas. */
async function newUser(): Promise<string> {
  const id = `u${++n}`;
  await db.insert(user).values({ id, name: id, email: `${id}@test.local` });
  return id;
}
beforeAll(async () => {
  db = await createLocalDb();
});

const DAY = "2026-12-08";
function invoice(overrides: Partial<InvoiceInput> = {}): InvoiceInput {
  return { client: "Atelier Nord", number: "F-2026-014", amount: "1200", issuedOn: "2026-10-27", dueOn: "2026-11-26", paidOn: null, ...overrides };
}
const add = async (userId: string, input: InvoiceInput) => (await createInvoice(db, userId, input)) as Invoice;
const form = (overrides: Record<string, string> = {}) => ({ client: "Atelier Nord", number: "F-1", amount: "100", issuedOn: "2026-11-01", dueOn: "2026-12-01", ...overrides });
const firstError = (input: unknown) => {
  const result = invoiceInput.safeParse(input);
  return result.success ? null : { field: result.error.issues[0].path[0], message: result.error.issues[0].message };
};

describe("statut déduit des dates", () => {
  test("encaissée dès qu'il y a une date de paiement, même après l'échéance", () => {
    expect(statusOf({ dueOn: "2026-11-26", paidOn: "2026-12-01" }, DAY)).toBe("encaissee");
  });
  test("en retard seulement si l'échéance est strictement passée", () => {
    expect(statusOf({ dueOn: "2026-12-07", paidOn: null }, DAY)).toBe("retard");
    expect(statusOf({ dueOn: DAY, paidOn: null }, DAY)).toBe("attente");
    expect(statusOf({ dueOn: "2026-12-09", paidOn: null }, DAY)).toBe("attente");
  });
  test("jours de retard, au singulier et au pluriel, y compris à cheval sur un changement d'heure", () => {
    expect(daysLate("2026-12-07", DAY)).toBe(1);
    expect(daysLate("2026-11-26", DAY)).toBe(12);
    expect(daysLate("2026-03-20", "2026-04-05")).toBe(16);
    expect(daysText(1)).toBe("1 jour");
    expect(daysText(12)).toBe("12 jours");
  });
  test("le jour courant est celui de Paris", () => {
    expect(today(new Date("2026-12-08T22:30:00Z"))).toBe("2026-12-08");
    expect(today(new Date("2026-12-08T23:30:00Z"))).toBe("2026-12-09");
    expect(today(new Date("2026-07-01T21:59:00Z"))).toBe("2026-07-01");
    expect(today(new Date("2026-07-01T22:01:00Z"))).toBe("2026-07-02");
  });
  test("décalage de jours", () => {
    expect(addDays("2026-12-08", -12)).toBe("2026-11-26");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("affichage", () => {
  test("montant : deux décimales, virgule, milliers séparés, euro après", () => {
    expect(formatAmount("1200.00")).toBe("1 200,00 €");
    expect(formatAmount("450.50")).toBe("450,50 €");
    expect(formatAmount("0")).toBe("0,00 €");
    expect(formatAmount("9999999.99")).toBe("9 999 999,99 €");
    expect(amountField("450.50")).toBe("450,50");
  });
  test("dates", () => {
    expect(formatDay("2026-11-26")).toBe("26/11/2026");
    expect(formatLongDay("2026-11-26")).toBe("26 novembre 2026");
    expect(formatLongDay("2026-08-01")).toBe("1er août 2026");
  });
});

describe("texte de relance", () => {
  // Montants et dates portent des espaces insécables : on compare à espaces ordinaires.
  const plain = (m: { subject: string; body: string }) => ({ subject: m.subject.replace(/[\u00a0\u202f]/g, " "), body: m.body.replace(/[\u00a0\u202f]/g, " ") });
  const source = { number: "F-2026-014", amount: "1200.00", dueOn: "2026-11-26" };

  test("rappel courtois : le modèle de la spec, au mot près, objet et message séparés", () => {
    expect(plain(reminder("courtois", source, "Camille Roux", DAY))).toEqual({
      subject: "Facture F-2026-014 — Camille Roux — rappel d'échéance",
      body: [
        "Bonjour,",
        "",
        "Sauf erreur de ma part, je n'ai pas encore reçu le règlement de la facture F-2026-014, d'un montant de 1 200,00 €, arrivée à échéance le 26 novembre 2026. Vous la trouverez en pièce jointe.",
        "",
        "Il s'agit sans doute d'un simple oubli : pourriez-vous m'indiquer la date à laquelle le paiement est prévu ?",
        "",
        "Si votre règlement a été émis entre-temps, merci de ne pas tenir compte de ce message.",
        "",
        "Bien cordialement,",
        "Camille Roux",
      ].join("\n"),
    });
  });
  test("relance ferme : le modèle de la spec, au mot près, objet et message séparés", () => {
    expect(plain(reminder("ferme", source, "Camille Roux", DAY))).toEqual({
      subject: "Facture F-2026-014 — Camille Roux — impayée, échue le 26 novembre 2026",
      body: [
        "Bonjour,",
        "",
        "La facture F-2026-014, d'un montant de 1 200,00 €, était payable le 26 novembre 2026. À ce jour, elle reste impayée, avec 12 jours de retard. Vous la trouverez de nouveau en pièce jointe.",
        "",
        "Je vous remercie de procéder à son règlement sous huit jours. Si un élément bloque le paiement (facture non reçue, référence manquante, désaccord sur la prestation), merci de me l'indiquer par retour afin que nous le réglions sans attendre.",
        "",
        "Cordialement,",
        "Camille Roux",
      ].join("\n"),
    });
  });
  test("un seul jour de retard s'écrit au singulier ; l'objet ne compte pas les jours", () => {
    const message = reminder("ferme", { ...source, dueOn: "2026-12-07" }, "Camille Roux", DAY);
    expect(message.body).toContain("avec 1 jour de retard.");
    expect(message.subject).not.toMatch(/jour/);
  });
  test("mêmes données, même texte ; ni pénalités, ni mise en demeure, ni « aujourd'hui », ni objet dans le corps", () => {
    for (const tone of ["courtois", "ferme"] as const) {
      const message = reminder(tone, source, "Camille Roux", DAY);
      expect(reminder(tone, source, "Camille Roux", DAY)).toEqual(message);
      const text = `${message.subject}\n${message.body}`.replace(/\u00a0|\u202f/g, " ");
      expect(text).not.toMatch(/pénalité|indemnité|mise en demeure|intérêts|aujourd'hui|par virement/i);
      expect(message.body).not.toMatch(/^Objet/);
      expect(message.body.startsWith("Bonjour,")).toBe(true);
    }
  });
});

describe("validation de la saisie", () => {
  test("une saisie correcte est nettoyée : espaces retirés, virgule acceptée", () => {
    const parsed = invoiceInput.parse(form({ client: "  Atelier Nord ", amount: " 1 200,5 " }));
    expect(parsed).toEqual({ client: "Atelier Nord", number: "F-1", amount: "1200.5", issuedOn: "2026-11-01", dueOn: "2026-12-01", paidOn: null });
    expect(invoiceInput.parse(form({ amount: "1200.50 €" })).amount).toBe("1200.50");
    expect(invoiceInput.parse(form({ paidOn: "" })).paidOn).toBeNull();
    expect(invoiceInput.parse(form({ paidOn: "2026-11-15" })).paidOn).toBe("2026-11-15");
  });
  test("chaque erreur désigne son champ", () => {
    expect(firstError(form({ client: "   " }))).toEqual({ field: "client", message: "Le client est obligatoire." });
    expect(firstError(form({ client: "x".repeat(81) }))?.field).toBe("client");
    expect(firstError(form({ number: "" }))).toEqual({ field: "number", message: "Le numéro est obligatoire." });
    expect(firstError(form({ number: "x".repeat(41) }))?.field).toBe("number");
    expect(firstError(form({ amount: "" }))).toEqual({ field: "amount", message: "Le montant est obligatoire." });
    expect(firstError(form({ amount: "0" }))).toEqual({ field: "amount", message: "Le montant doit être supérieur à zéro." });
    expect(firstError(form({ amount: "0,00" }))?.message).toBe("Le montant doit être supérieur à zéro.");
    expect(firstError(form({ amount: "12,345" }))?.message).toContain("2 décimales au plus");
    expect(firstError(form({ amount: "-5" }))?.field).toBe("amount");
    expect(firstError(form({ amount: "douze" }))?.field).toBe("amount");
    expect(firstError(form({ amount: "10000000" }))?.message).toContain("9 999 999,99");
    expect(firstError(form({ amount: "0009999999,99" }))).toBeNull();
    expect(firstError(form({ issuedOn: "" }))).toEqual({ field: "issuedOn", message: "La date d'émission est obligatoire." });
    expect(firstError(form({ dueOn: "2026-02-30" }))).toEqual({ field: "dueOn", message: "La date d'échéance est invalide." });
    expect(firstError(form({ issuedOn: "1999-12-31" }))?.message).toBe("La date d'émission est trop ancienne.");
    expect(firstError(form({ dueOn: "2101-01-01" }))?.message).toBe("La date d'échéance est trop lointaine.");
    expect(firstError({ ...form(), client: undefined })?.field).toBe("client");
  });
  test("les dates sont cohérentes entre elles", () => {
    const day = today();
    expect(firstError(form({ issuedOn: addDays(day, 1), dueOn: addDays(day, 30) }))).toEqual({ field: "issuedOn", message: "La date d'émission ne peut pas être dans le futur." });
    expect(firstError(form({ issuedOn: day, dueOn: day }))).toBeNull();
    expect(firstError(form({ issuedOn: "2026-11-01", dueOn: "2026-10-31" }))).toEqual({ field: "dueOn", message: "La date d'échéance ne peut pas précéder la date d'émission." });
    // Payée à la commande, facturée après : une date de paiement antérieure à l'émission est acceptée.
    expect(firstError(form({ paidOn: "2026-10-31" }))).toBeNull();
    expect(firstError(form({ paidOn: addDays(day, 1) }))).toEqual({ field: "paidOn", message: "La date de paiement ne peut pas être dans le futur." });
    expect(firstError(form({ paidOn: "pas une date" }))?.field).toBe("paidOn");
  });
  test("date de paiement seule : obligatoire, pas dans le futur, libre par rapport à l'émission", () => {
    const day = today();
    const check = (paidOn: string) => {
      const result = paymentInput.safeParse({ paidOn });
      return result.success ? null : result.error.issues[0].message;
    };
    expect(check("2026-11-01")).toBeNull();
    expect(check(day)).toBeNull();
    expect(check("")).toBe("La date de paiement est obligatoire.");
    expect(check("2026-10-31")).toBeNull();
    expect(check(addDays(day, 1))).toBe("La date de paiement ne peut pas être dans le futur.");
  });
});

describe("factures", () => {
  test("une facture enregistrée se relit telle quelle, montant à deux décimales", async () => {
    const u = await newUser();
    const created = await add(u, invoice({ amount: "450.5" }));
    expect(created).toMatchObject({ client: "Atelier Nord", number: "F-2026-014", amount: "450.50", issuedOn: "2026-10-27", dueOn: "2026-11-26", paidOn: null });
    expect(await getInvoice(db, u, created.id)).toEqual(created);
  });

  test("ordre : non encaissées de l'échéance la plus ancienne à la plus lointaine, puis encaissées du paiement le plus récent au plus ancien", async () => {
    const u = await newUser();
    await add(u, invoice({ number: "payee-ancienne", paidOn: "2026-11-01" }));
    await add(u, invoice({ number: "future", dueOn: "2027-01-15" }));
    await add(u, invoice({ number: "payee-recente", paidOn: "2026-12-01" }));
    await add(u, invoice({ number: "tres-en-retard", dueOn: "2026-10-28" }));
    await add(u, invoice({ number: "en-retard", dueOn: "2026-11-26" }));
    await add(u, invoice({ number: "en-retard-bis", dueOn: "2026-11-26" }));
    expect((await listInvoices(db, u)).map((i) => i.number)).toEqual(["tres-en-retard", "en-retard", "en-retard-bis", "future", "payee-recente", "payee-ancienne"]);
  });

  test("totaux : en attente et en retard s'excluent, les encaissées ne comptent pas, le calcul est exact", async () => {
    const u = await newUser();
    expect(await getTotals(db, u, DAY)).toEqual({ pending: "0.00", late: "0.00" });
    await add(u, invoice({ amount: "1000", dueOn: "2026-12-20" }));
    await add(u, invoice({ amount: "250.25", dueOn: DAY }));
    await add(u, invoice({ amount: "300", dueOn: "2026-12-07" }));
    await add(u, invoice({ amount: "99.99", dueOn: "2026-11-26" }));
    await add(u, invoice({ amount: "0.10", dueOn: "2026-11-26" }));
    await add(u, invoice({ amount: "0.20", dueOn: "2026-11-26" }));
    await add(u, invoice({ amount: "5000", paidOn: "2026-12-01" }));
    expect(await getTotals(db, u, DAY)).toEqual({ pending: "1250.25", late: "400.29" });
    // Le lendemain, la facture qui échoit aujourd'hui passe en retard.
    expect(await getTotals(db, u, "2026-12-09")).toEqual({ pending: "1000.00", late: "650.54" });
  });

  test("modifier, encaisser, annuler l'encaissement, supprimer", async () => {
    const u = await newUser();
    const created = await add(u, invoice());
    expect(await updateInvoice(db, u, created.id, invoice({ client: "Atelier Sud", dueOn: "2026-12-31" }))).toBe(true);
    expect(await getInvoice(db, u, created.id)).toMatchObject({ client: "Atelier Sud", dueOn: "2026-12-31" });
    expect(await markPaid(db, u, created.id, "2026-12-01")).toBe(true);
    expect((await getInvoice(db, u, created.id))?.paidOn).toBe("2026-12-01");
    expect(await updateInvoice(db, u, created.id, invoice({ paidOn: null }))).toBe(true);
    expect((await getInvoice(db, u, created.id))?.paidOn).toBeNull();
    expect(await deleteInvoice(db, u, created.id)).toBe(true);
    expect(await getInvoice(db, u, created.id)).toBeNull();
    expect(await deleteInvoice(db, u, created.id)).toBe(false);
  });

  test("un autre utilisateur ne peut ni lire, ni modifier, ni encaisser, ni supprimer", async () => {
    const alice = await newUser();
    const bob = await newUser();
    const created = await add(alice, invoice());
    expect(await listInvoices(db, bob)).toEqual([]);
    expect(await getTotals(db, bob, DAY)).toEqual({ pending: "0.00", late: "0.00" });
    expect(await getInvoice(db, bob, created.id)).toBeNull();
    expect(await updateInvoice(db, bob, created.id, invoice({ client: "Piraté" }))).toBe(false);
    expect(await markPaid(db, bob, created.id, "2026-12-01")).toBe(false);
    expect(await deleteInvoice(db, bob, created.id)).toBe(false);
    expect(await getInvoice(db, alice, created.id)).toEqual(created);
  });

  test("limite : compte les factures présentes, encaissées comprises ; en supprimer une libère une place", async () => {
    const u = await newUser();
    const first = (await createInvoice(db, u, invoice({ paidOn: "2026-12-01" }), 2)) as Invoice;
    expect(await createInvoice(db, u, invoice(), 2)).not.toBe("limite");
    expect(await createInvoice(db, u, invoice(), 2)).toBe("limite");
    expect(await listInvoices(db, u)).toHaveLength(2);
    await deleteInvoice(db, u, first.id);
    expect(await createInvoice(db, u, invoice(), 2)).not.toBe("limite");
    // La limite d'un utilisateur ne dépend pas des factures des autres.
    const other = await newUser();
    expect(await createInvoice(db, other, invoice(), 2)).not.toBe("limite");
  });

  test("deux ajouts simultanés ne dépassent pas la limite", async () => {
    const u = await newUser();
    const results = await Promise.all([createInvoice(db, u, invoice(), 1), createInvoice(db, u, invoice(), 1)]);
    expect(results.filter((r) => r === "limite")).toHaveLength(1);
    expect(await listInvoices(db, u)).toHaveLength(1);
  });

  test("la base refuse ce que la validation aurait dû arrêter", async () => {
    const u = await newUser();
    await expect(add(u, invoice({ amount: "0" }))).rejects.toThrow();
    await expect(add(u, invoice({ dueOn: "2026-10-01" }))).rejects.toThrow();
    // Paiement antérieur à l'émission : accepté jusque dans la base.
    expect(await add(u, invoice({ number: "acquittee", paidOn: "2026-10-01" }))).toMatchObject({ paidOn: "2026-10-01" });
  });
});
