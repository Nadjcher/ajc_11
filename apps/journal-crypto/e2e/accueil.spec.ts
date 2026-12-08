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
  await expect(limites).toContainText("coûts de financement ni la liquidation des positions à effet de levier");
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

test("CA-16 : l'accueil ne promet plus un « vrai résultat », dit que les frais sont déduits et répond non pour les impôts ; le formulaire porte les aides de saisie", async ({ page }) => {
  await page.goto("/");
  const texte = await page.locator("main").innerText();
  expect(texte).toContain("frais déduits quand vous les saisissez");
  expect(texte).toContain("Les positions vendeuses sont prises en charge.");
  expect(texte).toContain("le bilan additionne le résultat des trades où vous l'avez notée");
  expect(texte).not.toMatch(/vrai résultat|ce que chacune vous a coûté|comme à la vente à découvert/i);
  expect(texte).toContain("Résultat total, taux de réussite, gain moyen, perte moyenne et rapport entre les deux. Calculés sur vos trades à vous.");
  expect(texte).not.toContain("Quatre chiffres");
  await expect(page.getByTestId("limites")).toContainText("Il ne compte pas les coûts de financement ni la liquidation des positions à effet de levier");
  const question = page.locator("dl > div").filter({ hasText: "Puis-je m'en servir pour mes impôts ?" });
  await expect(question.locator("dd")).toHaveText("Non. Journal Crypto ne calcule pas de plus-value imposable et ne remplace ni un outil de déclaration ni un professionnel.");

  // Les conditions disent la même chose que le calcul.
  await page.goto("/cgu");
  await expect(page.getByRole("main")).toContainText("sans coût de financement ni liquidation des positions à effet de levier");
  await expect(page.getByRole("main")).not.toContainText("sans frais, sans effet de levier");

  await signUp(page, "Paco");
  const form = page.locator("form[data-ready=true]:visible");
  await expect(form.getByTestId("aide-pair")).toHaveText("Paire cotée en euro, en dollar ou en stablecoin (par exemple BTC/EUR). Gardez la même monnaie pour tous vos trades.");
  await expect(form.getByTestId("aide-quantity")).toHaveText("Nombre d'unités achetées ou vendues (taille totale de la position, levier compris).");
  await expect(form.getByTestId("aide-fees")).toHaveText("Total des frais de ce trade, achat et revente additionnés, dans la même monnaie que les prix. Laissez vide si vous ne les connaissez pas.");
  await expect(form.getByLabel("Paire")).toHaveAttribute("placeholder", "BTC/EUR");
  await expect(form.getByLabel("Paire")).toHaveAttribute("aria-describedby", "aide-pair");
  await expect(form.getByLabel("Date de clôture")).toBeVisible();
  await expect(form.getByLabel("Sens de la position").locator("option")).toHaveText(["Achat puis revente (long)", "Vente à découvert (short)"]);
});
