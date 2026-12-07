import { expect, test, type Page } from "@playwright/test";

async function ouvrir(page: Page, url = "/") {
  await page.goto(url);
  await expect(page.locator("main[data-ready=true]")).toBeVisible();
}

async function ajouter(page: Page, designation: string, quantite: string, prix: string) {
  await page.getByLabel("Désignation").fill(designation);
  await page.getByLabel("Quantité").fill(quantite);
  await page.getByLabel("Prix unitaire HT").fill(prix);
  await page.getByRole("button", { name: "Ajouter" }).click();
}

// Seulement les lignes visibles : après une navigation, la page précédente peut rester dans le DOM, masquée.
const lignes = (page: Page) => page.locator("[data-testid=ligne]:visible");
const total = (page: Page, nom: "ht" | "tva" | "ttc") => page.locator(`[data-testid=total-${nom}]:visible`);

test("CA-1 : un devis neuf est vide avec un total à zéro", async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByText("Aucune ligne pour l'instant")).toBeVisible();
  await expect(total(page, "ttc")).toHaveText("0,00 €");
});

test("CA-2 : ajouter une ligne l'affiche avec son total et vide le formulaire", async ({ page }) => {
  await ouvrir(page);
  await ajouter(page, "Pose carrelage", "2,5", "40");
  await expect(lignes(page)).toHaveCount(1);
  await expect(lignes(page).first()).toContainText("Pose carrelage");
  await expect(lignes(page).first().getByTestId("total-ligne")).toHaveText("100,00 €");
  await expect(page.getByLabel("Désignation")).toHaveValue("");
  await expect(page.getByLabel("Quantité")).toHaveValue("");
  await expect(page.getByLabel("Prix unitaire HT")).toHaveValue("");
  await expect(page.getByText("Aucune ligne pour l'instant")).toHaveCount(0);
});

test("CA-3 : les totaux suivent le taux de TVA", async ({ page }) => {
  await ouvrir(page);
  await ajouter(page, "Main d'œuvre", "1", "100");
  await expect(total(page, "ht")).toHaveText("100,00 €");
  await expect(total(page, "tva")).toHaveText("20,00 €");
  await expect(total(page, "ttc")).toHaveText("120,00 €");
  await page.getByLabel("TVA").selectOption({ label: "10 %" });
  await expect(total(page, "ht")).toHaveText("100,00 €");
  await expect(total(page, "tva")).toHaveText("10,00 €");
  await expect(total(page, "ttc")).toHaveText("110,00 €");
});

test("CA-4 : une ligne invalide affiche une erreur et n'est pas ajoutée", async ({ page }) => {
  await ouvrir(page);
  const erreur = page.getByTestId("erreur");

  await ajouter(page, "", "1", "10");
  await expect(erreur).toContainText("désignation");
  await ajouter(page, "Joint", "0", "10");
  await expect(erreur).toContainText("quantité");
  await ajouter(page, "Joint", "1", "-5");
  await expect(erreur).toContainText("prix");

  await expect(lignes(page)).toHaveCount(0);
  await expect(total(page, "ttc")).toHaveText("0,00 €");

  // Une saisie correcte ensuite efface l'erreur.
  await ajouter(page, "Joint", "1", "5");
  await expect(lignes(page)).toHaveCount(1);
  await expect(erreur).toHaveCount(0);
});

test("CA-5 : supprimer une ligne la retire et recalcule les totaux", async ({ page }) => {
  await ouvrir(page);
  await ajouter(page, "Peinture", "2", "30");
  await expect(lignes(page)).toHaveCount(1);
  await ajouter(page, "Enduit", "1", "40");
  await expect(lignes(page)).toHaveCount(2);
  await expect(total(page, "ht")).toHaveText("100,00 €");

  await page.getByRole("button", { name: "Supprimer Peinture" }).click();
  await expect(lignes(page)).toHaveCount(1);
  await expect(lignes(page).first()).toContainText("Enduit");
  await expect(total(page, "ht")).toHaveText("40,00 €");
  await expect(total(page, "ttc")).toHaveText("48,00 €");
});

test("CA-6 : le devis est retrouvé après rechargement", async ({ page }) => {
  await ouvrir(page);
  await page.getByLabel("Client").fill("Mme Durand");
  await page.getByLabel("Numéro de devis").fill("D-2026-014");
  await ajouter(page, "Dépannage", "1,5", "60");
  await page.getByLabel("TVA").selectOption({ label: "5,5 %" });
  await expect(total(page, "ttc")).toHaveText("94,95 €");

  await page.reload();
  await expect(page.locator("main[data-ready=true]")).toBeVisible();
  await expect(page.getByLabel("Client")).toHaveValue("Mme Durand");
  await expect(page.getByLabel("Numéro de devis")).toHaveValue("D-2026-014");
  await expect(lignes(page)).toHaveCount(1);
  await expect(lignes(page).first()).toContainText("Dépannage");
  await expect(page.getByLabel("TVA")).toHaveValue("550");
  await expect(total(page, "ttc")).toHaveText("94,95 €");
});

test("CA-7 : l'aperçu reprend le devis et propose l'impression", async ({ page }) => {
  await ouvrir(page);
  await page.getByLabel("Client").fill("M. Petit");
  await page.getByLabel("Numéro de devis").fill("D-7");
  await ajouter(page, "Pose carrelage", "2,5", "40");
  await expect(lignes(page)).toHaveCount(1);

  await page.getByRole("link", { name: "Aperçu" }).click();
  await expect(page).toHaveURL(/\/apercu$/);
  await expect(page.getByTestId("numero")).toHaveText("n° D-7");
  await expect(page.getByTestId("client")).toHaveText("Client : M. Petit");
  await expect(lignes(page)).toHaveCount(1);
  await expect(lignes(page).first()).toContainText("Pose carrelage");
  await expect(lignes(page).first()).toContainText("100,00 €");
  await expect(total(page, "ht")).toHaveText("100,00 €");
  await expect(total(page, "tva")).toHaveText("20,00 €");
  await expect(total(page, "ttc")).toHaveText("120,00 €");
  await expect(page.getByRole("button", { name: "Imprimer" })).toBeVisible();
});

test("CA-8 : l'aperçu d'un devis vide le dit et renvoie à la saisie", async ({ page }) => {
  await ouvrir(page, "/apercu");
  await expect(page.getByText("Ce devis est vide")).toBeVisible();
  await page.getByRole("link", { name: "Ajouter des lignes" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByLabel("Désignation")).toBeVisible();
});

test("un double clic n'ajoute qu'une ligne, et une saisie invalide juste après est signalée", async ({ page }) => {
  await ouvrir(page);
  await page.getByLabel("Désignation").fill("Joint");
  await page.getByLabel("Quantité").fill("1");
  await page.getByLabel("Prix unitaire HT").fill("5");
  await page.getByRole("button", { name: "Ajouter" }).dblclick();
  await expect(lignes(page)).toHaveCount(1);
  await expect(page.getByTestId("erreur")).toHaveCount(0);

  await ajouter(page, "", "1", "5");
  await expect(page.getByTestId("erreur")).toContainText("désignation");
  await expect(lignes(page)).toHaveCount(1);
});
