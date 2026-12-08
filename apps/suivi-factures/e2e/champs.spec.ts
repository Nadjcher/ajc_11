import { expect, newEmail, PASSWORD, ready, signUp, test } from "./helpers";

type Page = import("@playwright/test").Page;
const champ = (page: Page, name: string) => page.locator(`form:visible [name=${name}]`);
const erreur = (page: Page) => page.locator("[data-testid=erreur]:visible");
/** Le champ est marqué pour tous : `aria-invalid`, relié au message, et un contour différent de celui d'un champ sain. */
async function estMarque(page: Page, name: string, sain: string) {
  await expect(champ(page, name)).toHaveAttribute("aria-invalid", "true");
  await expect(champ(page, name)).toHaveAttribute("aria-describedby", (await erreur(page).getAttribute("id"))!);
  if (name !== "terms" && name !== "confirm") {
    await expect.poll(() => champ(page, name).evaluate((e) => getComputedStyle(e).borderTopColor)).not.toBe(sain);
  }
}
const contour = (page: Page, name: string) => champ(page, name).evaluate((e) => getComputedStyle(e).borderTopColor);
const envoyer = (page: Page) => page.locator("form:visible button[type=submit]").click();

test("inscription : chaque erreur marque le champ fautif, et lui seul ; le corriger retire la marque", async ({ page }) => {
  await page.goto("/inscription");
  await ready(page);
  const sain = await contour(page, "email");

  await envoyer(page);
  await estMarque(page, "name", sain);
  for (const autre of ["email", "password", "terms"]) await expect(champ(page, autre)).not.toHaveAttribute("aria-invalid");

  await champ(page, "name").fill("Zoé");
  await expect(champ(page, "name")).not.toHaveAttribute("aria-invalid");
  // Hors focus : un champ actif porte la couleur du focus, pas celle du repos.
  await champ(page, "name").blur();
  await expect.poll(() => contour(page, "name")).toBe(sain);

  await envoyer(page);
  await estMarque(page, "email", sain);
  await champ(page, "email").fill(newEmail());
  await champ(page, "password").fill("court");
  await envoyer(page);
  await estMarque(page, "password", sain);
  await champ(page, "password").fill(PASSWORD);
  await envoyer(page);
  await estMarque(page, "terms", sain);
  await expect(champ(page, "password")).not.toHaveAttribute("aria-invalid");
});

test("connexion : identifiants refusés, aucun champ n'est désigné (on ne dit pas lequel est faux)", async ({ page }) => {
  await page.goto("/connexion");
  await ready(page);
  await envoyer(page);
  await expect(champ(page, "email")).toHaveAttribute("aria-invalid", "true");

  await champ(page, "email").fill(newEmail());
  await champ(page, "password").fill(PASSWORD);
  await envoyer(page);
  await expect(erreur(page)).toHaveText("E-mail ou mot de passe incorrect.");
  for (const name of ["email", "password"]) await expect(champ(page, name)).not.toHaveAttribute("aria-invalid");
});

test("mot de passe oublié et réinitialisation : le champ fautif est marqué", async ({ page }) => {
  await page.goto("/mot-de-passe-oublie");
  await ready(page);
  const sain = await contour(page, "email");
  await envoyer(page);
  await estMarque(page, "email", sain);

  await page.goto("/reinitialisation?token=jeton-quelconque");
  await ready(page);
  await champ(page, "password").fill("court");
  await envoyer(page);
  await estMarque(page, "password", sain);
});

test("suppression du compte : mot de passe manquant ou faux, puis case non cochée", async ({ page }) => {
  await signUp(page, "Yann");
  await page.getByRole("link", { name: "Mon compte" }).click();
  await expect(page.locator("form[data-ready=true]:visible")).toBeVisible();
  const sain = await contour(page, "password");

  await envoyer(page);
  await estMarque(page, "password", sain);
  await champ(page, "password").fill(PASSWORD);
  await envoyer(page);
  await estMarque(page, "confirm", sain);

  await champ(page, "confirm").check();
  await champ(page, "password").fill("pas-le-bon-mot-de-passe");
  await envoyer(page);
  await expect(erreur(page)).toHaveText("Mot de passe incorrect.");
  await estMarque(page, "password", sain);
});
