import { expect, signUp, test } from "./helpers";
import { legal } from "../src/legal/config";

test("la page d'accueil dit ce que fait le produit, ce qu'il ne fait pas, et son prix", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Journal Crypto — le journal de trading des débutants en crypto");
  await expect(page.locator("meta[name=description]")).toHaveAttribute("content", /Gratuit jusqu'à 20 trades/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Savez-vous vraiment si vous gagnez en crypto ?");

  // Les limites sont annoncées, pas cachées.
  const limites = page.getByTestId("limites");
  await expect(limites).toContainText("chaque trade se saisit à la main");
  await expect(limites).toContainText("aucun conseil et aucun signal");
  await expect(limites).toContainText("pas les positions encore ouvertes");
  await expect(limites).toContainText("même monnaie");
  await expect(limites).toContainText("ni les frais ni l'effet de levier");
  await expect(page.getByTestId("avertissement")).toContainText("aucun conseil en investissement");
  await expect(page.getByTestId("avertissement")).toContainText("risque de perte en capital");

  // Le prix affiché est celui que l'app applique.
  await expect(page.getByTestId("offre-gratuite")).toContainText("Jusqu'à 20 trades");
  await expect(page.getByTestId("offre-pro")).toContainText("5 € par mois");
  // Le prix affiché est celui des conditions générales.
  await expect(page.getByTestId("offre-pro")).toContainText(legal.price);
  await page.goto("/cgu");
  await expect(page.getByRole("main")).toContainText(`abonnement payant : ${legal.price}`);
});

test("la page d'accueil ne promet ni gains, ni témoignages, ni chiffres inventés", async ({ page }) => {
  await page.goto("/");
  const texte = await page.locator("body").innerText();
  expect(texte).not.toMatch(/garanti|rentab|devenez riche|témoignage|utilisateurs nous font confiance|\d+\s?% de nos/i);
});

test("depuis l'accueil, on arrive à l'inscription ; une fois connecté, à son journal", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Commencer gratuitement" }).click();
  await expect(page).toHaveURL(/\/inscription$/);

  await signUp(page, "Nora");
  await page.goto("/");
  await page.getByRole("link", { name: "Ouvrir mon journal" }).click();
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
