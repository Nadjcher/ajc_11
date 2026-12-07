import { addProject, expect, newEmail, PASSWORD, projets, ready, signIn, signUp, test, watchConsole } from "./helpers";

test("inscription, déconnexion, reconnexion", async ({ page }) => {
  const errors = watchConsole(page);
  const email = await signUp(page, "Camille");

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();

  await signIn(page, email);
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByTestId("nom")).toHaveText("Camille");
  expect(errors).toEqual([]);
});

test("l'espace est inaccessible sans session", async ({ page, request }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/connexion$/);

  // Sans navigateur non plus : la page ne livre aucun contenu protégé.
  const response = await request.get("/app", { maxRedirects: 0 });
  expect(response.status()).toBeGreaterThanOrEqual(300);
  expect(response.status()).toBeLessThan(400);
});

test("un cookie de session inventé n'ouvre pas l'espace", async ({ page, context, baseURL }) => {
  // Le filtre rapide laisse passer tout cookie présent : c'est requireUser() qui doit refuser.
  await context.addCookies([{ name: "better-auth.session_token", value: "inventé.signature", url: baseURL! }]);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByTestId("nom")).toHaveCount(0);
});

test("après déconnexion, l'ancien cookie de session ne vaut plus rien", async ({ page, context }) => {
  await signUp(page, "Dominique");
  const cookies = await context.cookies();
  expect(cookies.some((c) => c.name.includes("session_token") && c.httpOnly)).toBe(true);

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/$/);

  // Un voleur de cookie le rejoue après la déconnexion.
  await context.addCookies(cookies);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("une action envoyée après la perte de session n'écrit rien", async ({ page, context }) => {
  const email = await signUp(page, "Bruno");
  await addProject(page, "Avant");

  await context.clearCookies();
  await page.getByLabel("Nom du projet").fill("Après la perte de session");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);

  await signIn(page, email);
  await expect(page).toHaveURL(/\/app$/);
  await expect(projets(page)).toHaveCount(1);
  await expect(projets(page).first()).toContainText("Avant");
});

test("mauvais mot de passe et compte inconnu donnent le même message", async ({ page }) => {
  const email = await signUp(page, "Élodie");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/$/);

  await signIn(page, email, "pas-le-bon-mot-de-passe");
  await expect(page.getByTestId("erreur")).toHaveText("E-mail ou mot de passe incorrect.");
  await expect(page).toHaveURL(/\/connexion$/);

  await signIn(page, newEmail("inconnu"));
  await expect(page.getByTestId("erreur")).toHaveText("E-mail ou mot de passe incorrect.");
});

test("l'inscription refuse un mot de passe court et une adresse déjà prise", async ({ page }) => {
  const email = await signUp(page, "Farid");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/inscription");
  await ready(page);
  await page.getByLabel("Nom").fill("Autre");
  await page.getByLabel("Adresse e-mail").fill(newEmail());
  await page.getByLabel("Mot de passe").fill("court");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByTestId("erreur")).toContainText("au moins 10 caractères");

  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByTestId("erreur")).toHaveText("Impossible de créer un compte avec cette adresse.");
  await expect(page).toHaveURL(/\/inscription$/);
});

test("une requête venue d'un autre site est refusée", async ({ request }) => {
  const response = await request.post("/api/auth/sign-in/email", {
    headers: { origin: "https://site-malveillant.example", cookie: "x=1" },
    data: { email: newEmail(), password: PASSWORD },
  });
  expect(response.status()).toBe(403);
});

test("les tentatives de connexion répétées depuis une même adresse sont bloquées", async ({ request, page }) => {
  const email = newEmail("cible");
  const statuses: number[] = [];
  for (let i = 0; i < 6; i++) {
    const response = await request.post("/api/auth/sign-in/email", { data: { email, password: `essai-numero-${i}` } });
    statuses.push(response.status());
  }
  expect(statuses[0]).toBe(401);
  expect(statuses).toContain(429);

  // Et l'interface le dit clairement, depuis la même adresse.
  await signIn(page, email, "encore-un-essai");
  await expect(page.getByTestId("erreur")).toHaveText("Trop de tentatives. Réessayez dans quelques instants.");
});
