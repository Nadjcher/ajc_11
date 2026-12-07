import { newClient, addProject, expect, projets, signUp, test } from "./helpers";

test("créer puis supprimer un projet", async ({ page }) => {
  await signUp(page, "Hugo");
  await expect(page.getByText("Aucun projet pour l'instant")).toBeVisible();

  await addProject(page, "Site vitrine");
  await expect(page.getByLabel("Nom du projet")).toHaveValue("");
  await expect(page.getByText("Aucun projet pour l'instant")).toHaveCount(0);

  await page.reload();
  await expect(projets(page)).toHaveCount(1);

  await page.getByRole("button", { name: "Supprimer Site vitrine" }).click();
  await expect(projets(page)).toHaveCount(0);
  await expect(page.getByText("Aucun projet pour l'instant")).toBeVisible();
});

test("un nom vide est refusé avec un message", async ({ page }) => {
  await signUp(page, "Inès");
  await page.getByLabel("Nom du projet").fill("   ");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(page.getByTestId("erreur")).toHaveText("Le nom est obligatoire.");
  await expect(projets(page)).toHaveCount(0);
});

test("un nom contenant du HTML est affiché comme du texte", async ({ page }) => {
  await signUp(page, "Jules");
  const name = `<img src=x onerror="document.title='pirate'">`;
  await addProject(page, name);
  await expect(projets(page).first()).toContainText(name);
  await expect(page).not.toHaveTitle("pirate");
});

test("deux utilisateurs ne voient pas les projets l'un de l'autre", async ({ browser }) => {
  const alice = await newClient(browser);
  const bob = await newClient(browser);

  await signUp(alice, "Alice");
  await addProject(alice, "Secret d'Alice");
  await signUp(bob, "Bob");

  await expect(bob.getByText("Aucun projet pour l'instant")).toBeVisible();
  await expect(bob.getByText("Secret d'Alice")).toHaveCount(0);
});

test("un utilisateur ne peut pas supprimer le projet d'un autre en forgeant la requête", async ({ browser }) => {
  const alice = await newClient(browser);
  const bob = await newClient(browser);

  await signUp(alice, "Alice");
  await addProject(alice, "Projet d'Alice");
  const idAlice = await projets(alice).first().locator("input[name=id]").inputValue();

  await signUp(bob, "Bob");
  await addProject(bob, "Projet de Bob");
  // Bob remplace l'identifiant de son propre formulaire par celui du projet d'Alice.
  await projets(bob).first().locator("input[name=id]").evaluate((input, id) => {
    (input as HTMLInputElement).value = id;
  }, idAlice);
  await bob.getByRole("button", { name: "Supprimer Projet de Bob" }).click();
  await bob.waitForLoadState("networkidle");

  await alice.reload();
  await expect(projets(alice).filter({ hasText: "Projet d'Alice" })).toHaveCount(1);
  await bob.reload();
  await expect(projets(bob).filter({ hasText: "Projet de Bob" })).toHaveCount(1);
});
