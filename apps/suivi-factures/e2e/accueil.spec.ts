import { expect, signUp, test } from "./helpers";
import { FREE_INVOICE_LIMIT } from "../src/features/billing/plan";
import { legal } from "../src/legal/config";

test("CA-15 : la page d'accueil donne le nom, la promesse, les trois fonctions, les limites, les deux plans avec leur prix, et mène à l'inscription", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Suivi Factures — le suivi d'encaissement des freelances");
  await expect(page.locator("meta[name=description]")).toHaveAttribute("content", /Gratuit jusqu'à 10 factures/);
  await expect(page.getByRole("main").getByText("Suivi Factures", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Voyez en un coup d'œil qui vous doit de l'argent, et relancez en un copier-coller.");

  // Les trois fonctions du brief.
  const fonctions = page.getByTestId("fonctions");
  await expect(fonctions.getByRole("listitem")).toHaveCount(3);
  await expect(fonctions).toContainText("Vos factures émises, au même endroit");
  await expect(fonctions).toContainText("En attente ou en retard, d'un coup d'œil");
  await expect(fonctions).toContainText("Un texte de relance prêt à copier");
  await expect(fonctions).toContainText("rappel courtois ou relance ferme");

  // Les limites sont annoncées, pas cachées.
  const limites = page.getByTestId("limites");
  await expect(limites).toContainText("Il n'émet pas de factures");
  await expect(limites).toContainText("Il n'envoie pas la relance");
  await expect(limites).toContainText("Il ne se connecte pas à votre banque");
  await expect(limites).toContainText("Ce n'est pas une mise en demeure formelle et il ne remplace pas un conseil juridique.");
  await expect(page.getByRole("main")).toContainText("Aucun autre utilisateur. Rien n'est public ni partagé");
  await expect(page.getByRole("main")).not.toContainText("Vous seul.");

  // Le prix affiché est celui que l'app applique et celui des conditions générales.
  expect(FREE_INVOICE_LIMIT).toBe(10);
  expect(legal.price).toBe("4 € par mois");
  await expect(page.getByTestId("offre-gratuite")).toContainText("Jusqu'à 10 factures");
  await expect(page.getByTestId("offre-pro")).toContainText(legal.price);
  await expect(page.getByTestId("offre-pro")).toContainText("Factures illimitées");

  await page.getByRole("link", { name: "Commencer gratuitement" }).click();
  await expect(page).toHaveURL(/\/inscription$/);
  await expect(page.getByRole("button", { name: "Créer mon compte" })).toBeVisible();

  await page.goto("/cgu");
  await expect(page.getByRole("main")).toContainText(`abonnement payant : ${legal.price}`);
});

test("la page d'accueil ne promet ni résultat, ni témoignages, ni chiffres inventés", async ({ page }) => {
  await page.goto("/");
  const texte = await page.locator("body").innerText();
  expect(texte).not.toMatch(/garanti|payé plus vite|fois plus|témoignage|utilisateurs nous font confiance|\d+\s?% de nos|\d+\s?%/i);
});

test("le second appel à l'action mène aussi à l'inscription ; une fois connecté, l'accueil ouvre les factures", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/inscription$/);

  await signUp(page, "Nora");
  await page.goto("/");
  await page.getByRole("link", { name: "Ouvrir mes factures" }).click();
  await expect(page).toHaveURL(/\/app$/);
});

test("l'accueil tient sur un écran de 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await expect(page.getByTestId("avertissement")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});

test("l'espace personnel n'est pas proposé aux moteurs de recherche", async ({ page, request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /app");
  expect(robots).toContain("Disallow: /api");
  await signUp(page, "Omar");
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
  await page.goto("/");
  await expect(page.locator("meta[name=robots]")).toHaveCount(0);
});
