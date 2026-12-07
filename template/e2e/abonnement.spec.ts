import { addProject, expect, newClient, projets, signUp, test } from "./helpers";

const plan = (page: import("@playwright/test").Page) => page.locator("[data-testid=plan]:visible");

async function fillFreePlan(page: import("@playwright/test").Page) {
  for (const name of ["Un", "Deux", "Trois"]) await addProject(page, name);
}

async function tryAdd(page: import("@playwright/test").Page, name: string) {
  await page.getByLabel("Nom du projet").fill(name);
  await page.getByRole("button", { name: "Ajouter" }).click();
}

test("le plan gratuit est limité, le paiement lève la limite, la résiliation la rétablit", async ({ page }) => {
  await signUp(page, "Karim");
  await fillFreePlan(page);
  await tryAdd(page, "Quatre");
  await expect(page.getByTestId("erreur")).toContainText("limité à 3 projets");
  await expect(projets(page)).toHaveCount(3);

  // Paiement
  await page.goto("/app/abonnement");
  await expect(plan(page)).toHaveText("Gratuit");
  await page.getByRole("button", { name: "Passer au plan Pro" }).click();
  await expect(page).toHaveURL(/\/dev\/paiement\?mode=paiement$/);
  await page.getByRole("button", { name: "Payer (simulation)" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement\?paiement=ok$/);
  await expect(plan(page)).toHaveText("Pro");
  await expect(page.getByText("Prochain renouvellement le")).toBeVisible();

  await page.goto("/app");
  await addProject(page, "Quatre");
  await expect(projets(page)).toHaveCount(4);

  // Résiliation
  await page.goto("/app/abonnement");
  await page.getByRole("button", { name: "Gérer mon abonnement" }).click();
  await expect(page).toHaveURL(/\/dev\/paiement\?mode=portail$/);
  await page.getByRole("button", { name: "Résilier (simulation)" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement$/);
  await expect(plan(page)).toHaveText("Gratuit");

  // Un nouvel abonnement après résiliation redonne le plan.
  await page.goto("/dev/paiement?mode=paiement");
  await page.getByRole("button", { name: "Payer (simulation)" }).click();
  await expect(plan(page)).toHaveText("Pro");
  await page.getByRole("button", { name: "Gérer mon abonnement" }).click();
  await page.getByRole("button", { name: "Résilier (simulation)" }).click();
  await expect(plan(page)).toHaveText("Gratuit");

  // Les projets existants restent ; on ne peut plus en ajouter au-delà de la limite.
  await page.goto("/app");
  await expect(projets(page)).toHaveCount(4);
  await tryAdd(page, "Cinq");
  await expect(page.getByTestId("erreur")).toContainText("limité à 3 projets");
});

test("le paiement d'un utilisateur ne donne rien à un autre", async ({ page, browser }) => {
  await signUp(page, "Payeur");
  await page.goto("/dev/paiement?mode=paiement");
  await page.getByRole("button", { name: "Payer (simulation)" }).click();
  await expect(plan(page)).toHaveText("Pro");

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
