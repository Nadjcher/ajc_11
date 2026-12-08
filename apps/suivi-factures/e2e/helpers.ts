import { test as base, expect, type Browser, type Page } from "@playwright/test";
import { addDays, today } from "../src/features/invoices/status";

export { expect };

function randomIp() {
  const n = () => 1 + Math.floor(Math.random() * 253);
  return `10.${n()}.${n()}.${n()}`;
}

/**
 * L'authentification limite le nombre de tentatives par adresse cliente, et cette protection
 * reste active pendant les tests. Chaque test se présente donc comme un client distinct.
 */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": randomIp() });
  },
});

/** Un second utilisateur, dans son propre navigateur et depuis sa propre adresse. */
export async function newClient(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
  return context.newPage();
}

export const PASSWORD = "mot-de-passe-solide-42";

let counter = 0;
export function newEmail(prefix = "user") {
  return `${prefix}-${Date.now()}-${counter++}-${Math.floor(Math.random() * 1e6)}@test.local`;
}

export async function ready(page: Page) {
  await expect(page.locator("main[data-ready=true]")).toBeVisible();
}

/** Lien contenu dans le dernier e-mail reçu par cette adresse dont l'objet correspond. */
export async function mailLink(page: Page, to: string, subject: RegExp): Promise<string> {
  let link: string | undefined;
  await expect(async () => {
    const response = await page.request.get(`/api/dev/outbox?to=${encodeURIComponent(to)}`);
    const mails = (await response.json()) as { subject: string; text: string }[];
    link = mails.findLast((m) => subject.test(m.subject))?.text.match(/https?:\/\/\S+/)?.[0];
    expect(link, `e-mail « ${subject} » pour ${to}`).toBeTruthy();
  }).toPass({ timeout: 5_000 });
  return link!;
}

/** Remplit et envoie le formulaire d'inscription, sans confirmer l'adresse. */
export async function register(page: Page, name: string, email = newEmail(), password = PASSWORD) {
  await page.goto("/inscription");
  await ready(page);
  await page.getByLabel("Nom").fill(name);
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByLabel(/J'accepte les conditions générales/).check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  return email;
}

/** Inscription complète : formulaire, puis ouverture du lien reçu par e-mail. */
export async function signUp(page: Page, name: string, email = newEmail()) {
  await register(page, name, email);
  await expect(page.getByTestId("confirmation")).toContainText(email);
  await page.goto(await mailLink(page, email, /Confirmez/));
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByTestId("nom")).toHaveText(name);
  return email;
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/connexion");
  await ready(page);
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Me connecter" }).click();
}

export const factures = (page: Page) => page.locator("[data-testid=facture]:visible");
export const facture = (page: Page, number: string) => factures(page).filter({ hasText: number });
export const formReady = (page: Page) => expect(page.locator("form[data-ready=true]:visible")).toBeVisible();
export const erreur = (page: Page, field = "") => page.locator(`[data-testid=erreur${field && `-${field}`}]:visible`);
export const total = (page: Page, which: "attente" | "retard") => page.locator(`[data-testid=total-${which}]:visible`);

/** Le jour courant de l'app (Paris), décalé de `offset` jours. */
export const day = (offset = 0) => addDays(today(), offset);

/** Texte affiché, sans tenir compte du type d'espace (insécable ou non). */
export const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");
/** Motif qui retrouve `text` quel que soit le type d'espace affiché. */
export const spaced = (text: string) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ \u00a0\u202f]"));

/**
 * Un champ du formulaire de facture visible. Après une navigation interne, la page précédente reste
 * dans le DOM, masquée, avec ses propres champs : on ne cible que le formulaire affiché.
 */
export const champ = (page: Page, label: string | RegExp) => page.locator("form[data-ready]:visible").getByLabel(label);

export type InvoiceEntry = { client?: string; number?: string; amount?: string; issued?: string; due?: string };

/** Remplit le formulaire de facture visible, sans l'envoyer. Par défaut : 100 € pour Atelier Nord, émise aujourd'hui, à échéance dans 30 jours. */
export async function fillInvoice(page: Page, f: InvoiceEntry = {}) {
  await formReady(page);
  await champ(page, "Client").fill(f.client ?? "Atelier Nord");
  await champ(page, "Numéro de facture").fill(f.number ?? "F-1");
  await champ(page, "Montant").fill(f.amount ?? "100");
  await champ(page, "Date d'émission").fill(f.issued ?? day());
  await champ(page, "Date d'échéance").fill(f.due ?? day(30));
}

/** Enregistre une facture depuis /app et attend qu'elle apparaisse dans la liste. */
export async function addInvoice(page: Page, f: InvoiceEntry = {}) {
  // Le formulaire et la liste arrivent ensemble : attendre l'un garantit que l'autre est affichée avant de compter.
  await formReady(page);
  const before = await factures(page).count();
  await fillInvoice(page, f);
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(factures(page)).toHaveCount(before + 1);
}

/** Une facture en retard de `days` jours, émise 30 jours avant son échéance. */
export const late = (days: number, f: InvoiceEntry = {}): InvoiceEntry => ({ issued: day(-days - 30), due: day(-days), ...f });

/** Marque encaissée la facture de ce numéro, à la date donnée (aujourd'hui par défaut), sans attendre le résultat. */
export async function encaisser(page: Page, number: string, paidOn?: string) {
  const row = facture(page, number);
  await row.getByRole("button", { name: "Encaisser" }).click();
  if (paidOn !== undefined) await row.getByLabel("Date de paiement").fill(paidOn);
  await row.getByRole("button", { name: "Confirmer l'encaissement" }).click();
}

/** Échoue le test si la page écrit une erreur dans la console. */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}
