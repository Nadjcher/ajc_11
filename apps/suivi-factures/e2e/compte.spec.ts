import { addInvoice, expect, factures, mailLink, newClient, newEmail, PASSWORD, ready, signIn, signUp, test } from "./helpers";

type Page = import("@playwright/test").Page;
const formulaire = (page: Page) => page.locator("form[data-ready=true]:visible");
const erreur = (page: Page) => page.locator("[data-testid=erreur]:visible");

async function ouvrirCompte(page: Page) {
  await page.getByRole("link", { name: "Mon compte" }).click();
  await expect(page).toHaveURL(/\/app\/compte$/);
  await expect(formulaire(page)).toBeVisible();
}

async function supprimer(page: Page, password: string, confirmer = true) {
  await formulaire(page).getByLabel("Mot de passe").fill(password);
  if (confirmer) await formulaire(page).getByLabel(/suppression est définitive/).check();
  await page.getByRole("button", { name: "Supprimer mon compte" }).click();
}

test("les pages légales sont accessibles depuis le pied de page et signalent qu'elles sont à compléter", async ({ page }) => {
  for (const [lien, titre] of [
    ["Mentions légales", "Mentions légales"],
    ["Conditions générales", "Conditions générales d'utilisation et de vente"],
    ["Confidentialité", "Politique de confidentialité"],
  ]) {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Informations légales" }).getByRole("link", { name: lien }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(titre);
    await expect(page.getByTestId("brouillon")).toBeVisible();
  }
  // Elles restent accessibles depuis l'espace connecté et les formulaires de compte.
  await page.goto("/inscription");
  await expect(page.getByRole("navigation", { name: "Informations légales" })).toBeVisible();
});

test("pas d'inscription sans accepter les conditions générales", async ({ page }) => {
  const email = newEmail();
  await page.goto("/inscription");
  await ready(page);
  await page.getByLabel("Nom").fill("Sans accord");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(erreur(page)).toHaveText("Vous devez accepter les conditions générales.");
  await expect(page.getByTestId("confirmation")).toHaveCount(0);
  expect(await (await page.request.get(`/api/dev/outbox?to=${encodeURIComponent(email)}`)).json()).toEqual([]);

  // Les conditions sont lisibles depuis le formulaire.
  await expect(page.getByRole("link", { name: "conditions générales", exact: true })).toHaveAttribute("href", "/cgu");
});

test("le serveur refuse lui-même une inscription sans acceptation, même hors du formulaire", async ({ page, baseURL }) => {
  const email = newEmail();
  for (const extra of [{}, { acceptedTerms: "1999-01" }, { termsVersion: "2026-12" }]) {
    const response = await page.request.post("/api/auth/sign-up/email", {
      headers: { origin: baseURL! },
      data: { name: "Forgé", email, password: PASSWORD, ...extra },
    });
    expect(response.status()).toBe(400);
  }
  expect(await (await page.request.get(`/api/dev/outbox?to=${encodeURIComponent(email)}`)).json()).toEqual([]);
});

test("Mon compte affiche la preuve d'acceptation et permet de télécharger ses données, et les siennes seulement", async ({ page, browser }) => {
  const autre = await newClient(browser);
  await signUp(autre, "Autre");
  await addInvoice(autre, { client: "SECRET SARL" });

  const email = await signUp(page, "Olga");
  await addInvoice(page, { client: "Atelier Nord", number: "F-7" });
  await ouvrirCompte(page);
  await expect(page.getByTestId("email")).toHaveText(email);
  await expect(page.getByTestId("conditions")).toContainText(/version \d{4}-\d{2}, acceptées le \d/);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Télécharger mes données" }).click()]);
  expect(download.suggestedFilename()).toBe("mes-donnees.json");
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString("utf8");
  const data = JSON.parse(text);

  expect(data.account).toMatchObject({ name: "Olga", email });
  expect(data.account.termsVersion).toMatch(/^\d{4}-\d{2}$/);
  expect(data.data.invoices.map((f: { client: string; number: string }) => `${f.client} ${f.number}`)).toEqual(["Atelier Nord F-7"]);
  expect(data.data.session.length).toBeGreaterThan(0);
  expect(text).not.toContain("SECRET");
  expect(text).not.toMatch(/"(token|password)"/);
  expect(data.account.emailVerified).toBe(true);
});

test("le téléchargement des données exige une session valide", async ({ request }) => {
  const anonyme = await request.get("/app/compte/export", { maxRedirects: 0 });
  expect([302, 307]).toContain(anonyme.status());
  const forge = await request.get("/app/compte/export", {
    maxRedirects: 0,
    headers: { cookie: "better-auth.session_token=invente.signature; __Secure-better-auth.session_token=invente.signature" },
  });
  expect(forge.status()).toBe(401);
});

test("la suppression du compte exige le mot de passe et une confirmation explicite", async ({ page }) => {
  await signUp(page, "Paula");
  await addInvoice(page, { number: "F-8" });
  await ouvrirCompte(page);

  await supprimer(page, PASSWORD, false);
  await expect(erreur(page)).toHaveText("Cochez la case pour confirmer la suppression.");
  await supprimer(page, "pas-le-bon-mot-de-passe");
  await expect(erreur(page)).toHaveText("Mot de passe incorrect.");

  await page.goto("/app");
  await expect(factures(page)).toHaveCount(1);
});

test("supprimer son compte efface tout : plus de session, plus de connexion, plus de données", async ({ page }) => {
  const email = await signUp(page, "Quentin");
  await addInvoice(page, { number: "DISPARUE-9" });
  await ouvrirCompte(page);
  await supprimer(page, PASSWORD);

  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(`a[href="/inscription"]:visible`).first()).toBeVisible();
  await page.goto("/app");
  await expect(page).toHaveURL(/\/connexion$/);

  await signIn(page, email);
  await expect(erreur(page)).toHaveText("E-mail ou mot de passe incorrect.");

  // L'adresse est libre : une nouvelle inscription repart d'un espace vide.
  await signUp(page, "Quentin", email);
  await expect(factures(page)).toHaveCount(0);
  await expect(page.getByText("DISPARUE-9")).toHaveCount(0);
});

test("un abonné peut supprimer son compte, et repart du plan gratuit s'il se réinscrit", async ({ page }) => {
  const email = await signUp(page, "Rita");
  await page.goto("/dev/paiement?mode=paiement");
  await page.getByRole("button", { name: "Payer (simulation)" }).click();
  await expect(page.locator("[data-testid=plan]:visible")).toHaveText("Pro");

  await page.goto("/app");
  await ouvrirCompte(page);
  await expect(page.getByText("Votre abonnement est résilié sur-le-champ")).toBeVisible();
  await supprimer(page, PASSWORD);
  await expect(page).toHaveURL(/\/$/);

  // Réinscrit avec la même adresse, il repart au plan gratuit.
  await signUp(page, "Rita", email);
  await page.goto("/app/abonnement");
  await expect(page.locator("[data-testid=plan]:visible")).toHaveText("Gratuit");
});

test("le lien de confirmation d'adresse reste valable après le passage par les pages légales", async ({ page }) => {
  // Parcours réel d'un nouvel inscrit : il lit les conditions dans un autre onglet avant de valider.
  const email = newEmail();
  await page.goto("/inscription");
  await ready(page);
  const [conditions] = await Promise.all([
    page.context().waitForEvent("page"),
    page.getByRole("link", { name: "conditions générales", exact: true }).click(),
  ]);
  await expect(conditions.getByRole("heading", { level: 1 })).toContainText("Conditions générales");
  await conditions.close();

  await page.getByLabel("Nom").fill("Sophie");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByLabel(/J'accepte les conditions générales/).check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.goto(await mailLink(page, email, /Confirmez/));
  await expect(page).toHaveURL(/\/app$/);
});
