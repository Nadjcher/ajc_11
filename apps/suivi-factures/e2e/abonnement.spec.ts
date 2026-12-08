import { addInvoice, champ, encaisser, erreur, expect, facture, factures, fillInvoice, late, newClient, signUp, test } from "./helpers";

type Page = import("@playwright/test").Page;
const plan = (page: Page) => page.locator("[data-testid=plan]:visible");

async function tryAdd(page: Page, number: string) {
  await fillInvoice(page, { number });
  await page.getByRole("button", { name: "Ajouter" }).click();
}
async function pay(page: Page) {
  await page.goto("/dev/paiement?mode=paiement");
  await page.getByRole("button", { name: "Payer (simulation)" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement\?paiement=ok$/);
  await expect(plan(page)).toHaveText("Pro");
}

test("CA-14 : au plan gratuit la 11ᵉ facture est refusée, encaissées comprises ; supprimer libère une place ; le plan Pro lève la limite ; après résiliation les factures restent et l'ajout est refusé", async ({ page }) => {
  test.setTimeout(120_000);
  await signUp(page, "Karim");
  await addInvoice(page, late(5, { number: "N-01" }));
  for (let i = 2; i <= 10; i++) await addInvoice(page, { number: `N-${String(i).padStart(2, "0")}` });
  // Une facture encaissée continue de compter.
  await encaisser(page, "N-01");
  await expect(facture(page, "N-01").getByTestId("statut")).toHaveText("Encaissée");

  await tryAdd(page, "N-11");
  await expect(erreur(page)).toContainText("limité à 10 factures");
  await expect(factures(page)).toHaveCount(10);
  // La saisie refusée n'est pas perdue, et le message mène à l'abonnement.
  await expect(champ(page, "Numéro de facture")).toHaveValue("N-11");
  await expect(erreur(page).getByRole("link", { name: "Passer au plan Pro" })).toHaveAttribute("href", "/app/abonnement");

  // Supprimer une facture libère une place, une seule.
  await page.getByRole("button", { name: "Supprimer la facture N-02" }).click();
  await page.getByRole("button", { name: "Confirmer la suppression" }).click();
  await expect(factures(page)).toHaveCount(9);
  await addInvoice(page, { number: "N-11" });
  await expect(factures(page)).toHaveCount(10);
  await tryAdd(page, "N-12");
  await expect(erreur(page)).toContainText("limité à 10 factures");
  await expect(factures(page)).toHaveCount(10);

  // Paiement, en partant du lien du message.
  await erreur(page).getByRole("link", { name: "Passer au plan Pro" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement$/);
  await expect(plan(page)).toHaveText("Gratuit");
  await expect(page.getByText("Jusqu'à 10 factures. Le plan Pro lève cette limite.")).toBeVisible();
  await page.getByRole("button", { name: "Passer au plan Pro" }).click();
  await expect(page).toHaveURL(/\/dev\/paiement\?mode=paiement$/);
  await page.getByRole("button", { name: "Payer (simulation)" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement\?paiement=ok$/);
  await expect(plan(page)).toHaveText("Pro");
  await expect(page.getByText("Factures illimitées.")).toBeVisible();

  await page.goto("/app");
  await addInvoice(page, { number: "N-12" });
  await expect(factures(page)).toHaveCount(11);

  // Résiliation
  await page.goto("/app/abonnement");
  await page.getByRole("button", { name: "Gérer mon abonnement" }).click();
  await expect(page).toHaveURL(/\/dev\/paiement\?mode=portail$/);
  await page.getByRole("button", { name: "Résilier (simulation)" }).click();
  await expect(page).toHaveURL(/\/app\/abonnement$/);
  await expect(plan(page)).toHaveText("Gratuit");

  await page.goto("/app");
  await expect(factures(page)).toHaveCount(11);
  await tryAdd(page, "N-13");
  await expect(erreur(page)).toContainText("limité à 10 factures");
  await expect(factures(page)).toHaveCount(11);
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
