import { addInvoice, expect, factures, fillInvoice, mailLink, newClient, newEmail, PASSWORD, ready, register, signIn, signUp, test, watchConsole } from "./helpers";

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
  await addInvoice(page, { number: "AVANT-1" });

  await context.clearCookies();
  await fillInvoice(page, { number: "APRES-2" });
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);

  await signIn(page, email);
  await expect(page).toHaveURL(/\/app$/);
  await expect(factures(page)).toHaveCount(1);
  await expect(factures(page).first()).toContainText("AVANT-1");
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

test("l'inscription refuse un mot de passe court", async ({ page }) => {
  await register(page, "Autre", newEmail(), "court");
  await expect(page.getByTestId("erreur")).toContainText("au moins 10 caractères");
  await expect(page).toHaveURL(/\/inscription$/);
});

test("sans confirmation de l'adresse, pas de connexion", async ({ page }) => {
  const email = await register(page, "Farid");
  await expect(page.getByTestId("confirmation")).toContainText(email);

  await page.goto("/app");
  await expect(page).toHaveURL(/\/connexion$/);

  await signIn(page, email);
  await expect(page.getByTestId("erreur")).toContainText("Confirmez d'abord votre adresse");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("s'inscrire avec une adresse déjà prise ne révèle rien et prévient le titulaire", async ({ page, browser }) => {
  const email = await signUp(page, "Titulaire");

  const intrus = await newClient(browser);
  await register(intrus, "Intrus", email, "un-autre-mot-de-passe-9");
  // Même écran que pour une adresse libre.
  await expect(intrus.getByTestId("confirmation")).toContainText(email);
  await mailLink(page, email, /déjà un compte/);

  // Le compte du titulaire est intact.
  await signIn(intrus, email, "un-autre-mot-de-passe-9");
  await expect(intrus.getByTestId("erreur")).toHaveText("E-mail ou mot de passe incorrect.");
});

test("mot de passe oublié : le lien reçu permet d'en choisir un nouveau", async ({ page }) => {
  const errors = watchConsole(page);
  const email = await signUp(page, "Gaëlle");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/connexion");
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click();
  await expect(page).toHaveURL(/\/mot-de-passe-oublie$/);
  // Rechargement : après une navigation interne, la page de connexion reste dans le DOM, masquée, avec les mêmes libellés.
  await page.reload();
  await ready(page);
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir le lien" }).click();
  await expect(page.getByTestId("confirmation")).toContainText("Si un compte existe");

  await page.goto(await mailLink(page, email, /Réinitialisez/));
  await expect(page).toHaveURL(/\/reinitialisation\?token=/);
  await ready(page);
  const nouveau = "nouveau-mot-de-passe-77";
  await page.getByLabel("Nouveau mot de passe").fill(nouveau);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByTestId("notice")).toContainText("Mot de passe modifié");

  await signIn(page, email);
  await expect(page.getByTestId("erreur")).toHaveText("E-mail ou mot de passe incorrect.");
  await signIn(page, email, nouveau);
  await expect(page).toHaveURL(/\/app$/);
  expect(errors.filter((e) => !e.includes("401"))).toEqual([]);
});

test("mot de passe oublié : même réponse pour une adresse inconnue", async ({ page }) => {
  await page.goto("/mot-de-passe-oublie");
  await ready(page);
  await page.getByLabel("Adresse e-mail").fill(newEmail("inconnu"));
  await page.getByRole("button", { name: "Recevoir le lien" }).click();
  await expect(page.getByTestId("confirmation")).toContainText("Si un compte existe");
});

test("un lien de réinitialisation sans jeton est refusé proprement", async ({ page }) => {
  await page.goto("/reinitialisation");
  await expect(page.getByTestId("erreur")).toContainText("incomplet, déjà utilisé ou expiré");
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
