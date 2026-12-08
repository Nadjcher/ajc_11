import { test as base, expect, type Browser, type Page } from "@playwright/test";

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

export const trades = (page: Page) => page.locator("[data-testid=trade]:visible");
export const formReady = (page: Page) => expect(page.locator("form[data-ready=true]:visible")).toBeVisible();

/**
 * Un champ du formulaire de trade visible. Après une navigation interne, la page précédente reste
 * dans le DOM, masquée, avec ses propres champs : on ne cible que le formulaire affiché.
 */
export const champ = (page: Page, label: string) => page.locator("form[data-ready]:visible").getByLabel(label);

export type TradeEntry = { pair?: string; side?: "Achat" | "Vente"; entry?: string; exit?: string; quantity?: string; fees?: string; date?: string; reason?: string; mistake?: string };
const SIDES = { Achat: "Achat puis revente (long)", Vente: "Vente à découvert (short)" };

/** Remplit le formulaire de trade visible, sans l'envoyer. Par défaut : achat de 2 BTC/USDT, 100 → 110, soit +20,00. */
export async function fillTrade(page: Page, t: TradeEntry = {}) {
  await formReady(page);
  await champ(page, "Paire").fill(t.pair ?? "BTC/USDT");
  await champ(page, "Sens de la position").selectOption({ label: SIDES[t.side ?? "Achat"] });
  await champ(page, "Prix d'entrée").fill(t.entry ?? "100");
  await champ(page, "Prix de sortie").fill(t.exit ?? "110");
  await champ(page, "Quantité").fill(t.quantity ?? "2");
  if (t.fees !== undefined) await champ(page, "Frais payés").fill(t.fees);
  if (t.date !== undefined) await champ(page, "Date de clôture").fill(t.date);
  if (t.reason !== undefined) await champ(page, "Raison de l'entrée").fill(t.reason);
  if (t.mistake !== undefined) await champ(page, "Erreur commise").selectOption({ label: t.mistake });
}

/** Note un trade depuis /app et attend qu'il apparaisse dans la liste. */
export async function addTrade(page: Page, t: TradeEntry = {}) {
  // Le formulaire et la liste arrivent ensemble : attendre l'un garantit que l'autre est affichée avant de compter.
  await formReady(page);
  const before = await trades(page).count();
  await fillTrade(page, t);
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(trades(page)).toHaveCount(before + 1);
}

/** Un achat d'une unité entré à 100 dont le résultat vaut `result`. */
export const worth = (result: number, t: TradeEntry = {}): TradeEntry => ({ quantity: "1", exit: String(100 + result), ...t });

/** Échoue le test si la page écrit une erreur dans la console. */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}
