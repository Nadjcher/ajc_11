import { addTrade, champ, expect, fillTrade, newClient, signUp, test, trades } from "./helpers";

type Page = import("@playwright/test").Page;
const plan = (page: Page) => page.locator("[data-testid=plan]:visible");
const erreur = (page: Page) => page.locator("[data-testid=erreur]:visible");

async function fillFreePlan(page: Page) {
  for (let i = 1; i <= 20; i++) await addTrade(page, { pair: `T${i}/USDT` });
}
async function tryAdd(page: Page, pair: string) {
  await fillTrade(page, { pair });
  await page.getByRole("button", { name: "Ajouter" }).click();
}
async function pay(page: Page) {
  await page.goto("/dev/paiement?mode=paiement");
  await page.getByRole("button", { name: "Payer (simulation)" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement\?paiement=ok$/);
  await expect(plan(page)).toHaveText("Pro");
}

test("CA-12 : au plan gratuit, le 21ᵉ trade est refusé ; supprimer un trade libère une place", async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page, "Karim");
  await fillFreePlan(page);

  await tryAdd(page, "T21/USDT");
  await expect(erreur(page)).toContainText("limité à 20 trades");
  await expect(trades(page)).toHaveCount(20);
  // La saisie refusée n'est pas perdue, et le message mène à l'abonnement.
  await expect(champ(page, "Paire")).toHaveValue("T21/USDT");
  await expect(erreur(page).getByRole("link", { name: "Passer au plan Pro" })).toHaveAttribute("href", "/app/abonnement");

  // La limite compte les trades existants : en supprimer un permet d'en noter un autre.
  await page.getByRole("button", { name: "Supprimer T1/USDT" }).click();
  await page.getByRole("button", { name: "Confirmer la suppression" }).click();
  await expect(trades(page)).toHaveCount(19);
  await addTrade(page, { pair: "NOUVEAU/USDT" });
  await expect(trades(page)).toHaveCount(20);
  await tryAdd(page, "ENCORE/USDT");
  await expect(erreur(page)).toContainText("limité à 20 trades");
  await expect(trades(page)).toHaveCount(20);
});

test("CA-13 : le plan Pro lève la limite ; après résiliation les trades restent, l'ajout est refusé", async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page, "Lina");
  await fillFreePlan(page);
  await tryAdd(page, "T21/USDT");
  await expect(erreur(page)).toContainText("limité à 20 trades");

  // Paiement, en partant du lien du message.
  await erreur(page).getByRole("link", { name: "Passer au plan Pro" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement$/);
  await expect(plan(page)).toHaveText("Gratuit");
  await expect(page.getByText("Jusqu'à 20 trades")).toBeVisible();
  await page.getByRole("button", { name: "Passer au plan Pro" }).click();
  await expect(page).toHaveURL(/\/dev\/paiement\?mode=paiement$/);
  await page.getByRole("button", { name: "Payer (simulation)" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement\?paiement=ok$/);
  await expect(plan(page)).toHaveText("Pro");
  await expect(page.getByText("Prochain renouvellement le")).toBeVisible();

  await page.goto("/app");
  await addTrade(page, { pair: "T21/USDT" });
  await expect(trades(page)).toHaveCount(21);

  // Résiliation
  await page.goto("/app/abonnement");
  await page.getByRole("button", { name: "Gérer mon abonnement" }).click();
  await expect(page).toHaveURL(/\/dev\/paiement\?mode=portail$/);
  await page.getByRole("button", { name: "Résilier (simulation)" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement$/);
  await expect(plan(page)).toHaveText("Gratuit");

  await page.goto("/app");
  await expect(trades(page)).toHaveCount(21);
  await tryAdd(page, "T22/USDT");
  await expect(erreur(page)).toContainText("limité à 20 trades");
  await expect(trades(page)).toHaveCount(21);
});

test("un nouvel abonnement après résiliation redonne le plan Pro", async ({ page }) => {
  await signUp(page, "Mona");
  await pay(page);
  await page.getByRole("button", { name: "Gérer mon abonnement" }).click();
  await page.getByRole("button", { name: "Résilier (simulation)" }).click();
  await expect(plan(page)).toHaveText("Gratuit");
  await pay(page);
});

test("le paiement d'un utilisateur ne donne rien à un autre", async ({ page, browser }) => {
  await signUp(page, "Payeur");
  await pay(page);

  const autre = await newClient(browser);
  await signUp(autre, "Autre");
  await autre.goto("/app/abonnement");
  await expect(plan(autre)).toHaveText("Gratuit");
});

test("une notification de paiement non signée ou mal signée ne change rien", async ({ page, request }) => {
  await signUp(page, "Louise");
  // La fausse notification vise le vrai compte : si la signature n'était pas vérifiée, il passerait Pro.
  const session = await (await page.request.get("/api/auth/get-session")).json();
  const userId: string = session.user.id;
  expect(userId).toBeTruthy();
  const forged = {
    id: "evt_forgé",
    type: "customer.subscription.created",
    created: Math.floor(Date.now() / 1000),
    data: { object: { id: "sub_x", customer: "cus_x", status: "active", metadata: { userId }, items: { data: [] } } },
  };
  const unsigned = await request.post("/api/billing/webhook", { data: forged });
  expect(unsigned.status()).toBe(400);
  const badlySigned = await request.post("/api/billing/webhook", {
    data: forged,
    headers: { "stripe-signature": `t=${forged.created},v1=${"0".repeat(64)}` },
  });
  expect(badlySigned.status()).toBe(400);

  await page.goto("/app/abonnement");
  await expect(plan(page)).toHaveText("Gratuit");
});

test("les pages d'abonnement et de paiement simulé exigent une session", async ({ page }) => {
  await page.goto("/app/abonnement");
  await expect(page).toHaveURL(/\/connexion$/);
  await page.goto("/dev/paiement?mode=paiement");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("au retour du paiement, tant que la confirmation n'est pas arrivée, on ne propose pas de payer à nouveau", async ({ page }) => {
  await signUp(page, "Noé");
  await page.goto("/app/abonnement?paiement=ok");
  await expect(plan(page)).toHaveText("Gratuit");
  await expect(page.getByText("confirmation en cours")).toBeVisible();
  await expect(page.getByRole("button", { name: "Passer au plan Pro" })).toHaveCount(0);
});
