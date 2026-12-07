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

export async function signUp(page: Page, name: string, email = newEmail()) {
  await page.goto("/inscription");
  await ready(page);
  await page.getByLabel("Nom").fill(name);
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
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

export const projets = (page: Page) => page.locator("[data-testid=projet]:visible");

export async function addProject(page: Page, name: string) {
  await page.getByLabel("Nom du projet").fill(name);
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(projets(page).filter({ hasText: name })).toHaveCount(1);
}

/** Échoue le test si la page écrit une erreur dans la console. */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}
