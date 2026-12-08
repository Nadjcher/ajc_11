import { addTrade, champ, expect, fillTrade, formReady, newClient, signUp, test, trades, worth } from "./helpers";

const VIDE = "Aucun trade pour l'instant";
const resultat = (page: import("@playwright/test").Page) => page.locator("[data-testid=resultat]:visible");
const erreur = (page: import("@playwright/test").Page, champ: string) => page.locator(`[data-testid=erreur-${champ}]:visible`);

test("CA-1 : sans trade, la liste invite à noter le premier", async ({ page }) => {
  await signUp(page, "Ana");
  await expect(page.getByText(VIDE)).toBeVisible();
  await expect(trades(page)).toHaveCount(0);
});

test("CA-2 : une position longue de 2 unités entrée à 100 et sortie à 110 affiche « Long » et +20,00", async ({ page }) => {
  await signUp(page, "Bea");
  // « Achat puis revente (long) » est le choix proposé par défaut.
  await expect(champ(page, "Sens de la position")).toHaveValue("achat");
  await expect(champ(page, "Sens de la position").locator("option:checked")).toHaveText("Achat puis revente (long)");
  await addTrade(page, { pair: "btc/eur", side: "Achat", entry: "100", exit: "110", quantity: "2" });
  await expect(page.getByText(VIDE)).toHaveCount(0);
  await expect(trades(page).first()).toContainText("BTC/EUR");
  await expect(trades(page).first().getByTestId("sens")).toHaveText("Long");
  await expect(resultat(page)).toHaveText("+20,00");
  // Le formulaire est prêt pour le trade suivant.
  await expect(champ(page, "Paire")).toHaveValue("");

  // Enregistré pour de bon : toujours là après rechargement.
  await page.reload();
  await expect(resultat(page)).toHaveText("+20,00");
});

test("CA-3 : une vente à découvert de 2 unités entrée à 100 et sortie à 110 affiche « Short » et −20,00", async ({ page }) => {
  await signUp(page, "Cléo");
  await addTrade(page, { side: "Vente", entry: "100", exit: "110", quantity: "2" });
  await expect(trades(page).first().getByTestId("sens")).toHaveText("Short");
  await expect(resultat(page)).toHaveText("−20,00");
  // Et une vente rachetée plus bas est un gain.
  await addTrade(page, { side: "Vente", entry: "100", exit: "90,5", quantity: "2" });
  await expect(resultat(page).first()).toHaveText("+19,00");
});

test("CA-4 : paire vide, prix à zéro ou date future sont refusés, la saisie est conservée", async ({ page }) => {
  await signUp(page, "Dany");
  await fillTrade(page, { pair: "   ", entry: "0", exit: "110", quantity: "3", date: "2999-01-01", reason: "Cassure du range" });
  await page.getByRole("button", { name: "Ajouter" }).click();

  await expect(erreur(page, "pair")).toHaveText("La paire est obligatoire.");
  await expect(erreur(page, "entryPrice")).toHaveText("Le prix d'entrée doit être supérieur à zéro.");
  await expect(erreur(page, "tradedOn")).toHaveText("La date ne peut pas être dans le futur.");
  await expect(trades(page)).toHaveCount(0);
  await expect(page.getByText(VIDE)).toBeVisible();

  // Le reste de la saisie n'est pas perdu.
  await expect(champ(page, "Prix de sortie")).toHaveValue("110");
  await expect(champ(page, "Quantité")).toHaveValue("3");
  await expect(champ(page, "Raison de l'entrée")).toHaveValue("Cassure du range");

  // Corriger suffit : pas besoin de tout retaper.
  await champ(page, "Paire").fill("ETH/USDT");
  await champ(page, "Prix d'entrée").fill("100");
  await champ(page, "Date de clôture").fill("2026-01-15");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(trades(page)).toHaveCount(1);
  await expect(resultat(page)).toHaveText("+30,00");
});

test("CA-5 : modifier le prix de sortie d'un trade change son résultat", async ({ page }) => {
  await signUp(page, "Eli");
  await addTrade(page, { reason: "Support tenu", mistake: "Émotion" });
  await page.getByRole("link", { name: "Modifier BTC/USDT" }).click();
  await expect(page).toHaveURL(/\/app\/trades\/[0-9a-f-]{36}$/);
  await formReady(page);

  // Le formulaire reprend le trade tel qu'il a été noté.
  await expect(champ(page, "Prix de sortie")).toHaveValue("110");
  await expect(champ(page, "Raison de l'entrée")).toHaveValue("Support tenu");
  await expect(champ(page, "Erreur commise")).toHaveValue("emotion");

  await champ(page, "Prix de sortie").fill("95");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(trades(page)).toHaveCount(1);
  await expect(resultat(page)).toHaveText("−10,00");
});

test("CA-6 : supprimer un trade demande confirmation, puis le retire de la liste", async ({ page }) => {
  await signUp(page, "Flo");
  await addTrade(page, { pair: "SOL/USDT" });
  await addTrade(page, { pair: "ETH/USDT" });

  // Annuler ne supprime rien.
  await page.getByRole("button", { name: "Supprimer SOL/USDT" }).click();
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(trades(page)).toHaveCount(2);

  await page.getByRole("button", { name: "Supprimer SOL/USDT" }).click();
  await page.getByRole("button", { name: "Confirmer la suppression" }).click();
  await expect(trades(page)).toHaveCount(1);
  await expect(trades(page).first()).toContainText("ETH/USDT");
  await page.reload();
  await expect(trades(page)).toHaveCount(1);
});

test("CA-7 : un autre utilisateur ne voit ce trade ni dans sa liste, ni dans son bilan, ni à son adresse", async ({ browser }) => {
  const alice = await newClient(browser);
  const bob = await newClient(browser);
  await signUp(alice, "Alice");
  await addTrade(alice, { pair: "SECRET/USDT" });
  const lien = await alice.getByRole("link", { name: "Modifier SECRET/USDT" }).getAttribute("href");

  await signUp(bob, "Bob");
  await expect(bob.getByText(VIDE)).toBeVisible();
  await expect(bob.getByText("SECRET/USDT")).toHaveCount(0);
  await bob.goto("/app/bilan");
  await expect(bob.getByText("Notez au moins un trade pour voir votre bilan")).toBeVisible();

  await bob.goto(lien!);
  await expect(bob.getByText("Page introuvable")).toBeVisible();
  await expect(bob.getByText("SECRET/USDT")).toHaveCount(0);
  await expect(champ(bob, "Paire")).toHaveCount(0);
});

test("CA-8 : forger une demande de modification ou de suppression ne touche pas le trade d'un autre", async ({ browser }) => {
  const alice = await newClient(browser);
  const bob = await newClient(browser);
  await signUp(alice, "Alice");
  await addTrade(alice, { pair: "ALICE/USDT" });
  const idAlice = (await alice.getByRole("link", { name: "Modifier ALICE/USDT" }).getAttribute("href"))!.split("/").pop()!;
  const remplacer = (input: Element, id: string) => {
    (input as HTMLInputElement).value = id;
  };

  await signUp(bob, "Bob");
  await addTrade(bob, { pair: "BOB/USDT" });

  // Modification : Bob remplace l'identifiant de son propre formulaire par celui du trade d'Alice.
  await bob.getByRole("link", { name: "Modifier BOB/USDT" }).click();
  await formReady(bob);
  await bob.locator("form:visible input[name=id]").evaluate(remplacer, idAlice);
  await champ(bob, "Prix de sortie").fill("1");
  await bob.getByRole("button", { name: "Enregistrer" }).click();
  await expect(bob.locator("[data-testid=erreur]:visible")).toHaveText(/introuvable/);

  // Suppression : même manœuvre sur le formulaire de confirmation.
  await bob.goto("/app");
  await bob.getByRole("button", { name: "Supprimer BOB/USDT" }).click();
  await bob.locator("[data-testid=trade]:visible input[name=id]").evaluate(remplacer, idAlice);
  await bob.getByRole("button", { name: "Confirmer la suppression" }).click();
  await bob.waitForLoadState("networkidle");

  await alice.reload();
  await expect(trades(alice)).toHaveCount(1);
  await expect(trades(alice).first()).toContainText("ALICE/USDT");
  await expect(alice.locator("[data-testid=resultat]:visible")).toHaveText("+20,00");
  // Le trade de Bob, lui, n'a pas bougé non plus : la demande forgée n'a rien fait du tout.
  await bob.reload();
  await expect(trades(bob)).toHaveCount(1);
  await expect(bob.locator("[data-testid=resultat]:visible")).toHaveText("+20,00");
});

test("CA-9 : sans trade, le bilan invite à en noter un", async ({ page }) => {
  await signUp(page, "Gil");
  await page.getByRole("link", { name: "Bilan" }).click();
  await expect(page).toHaveURL(/\/app\/bilan$/);
  await expect(page.getByText("Notez au moins un trade pour voir votre bilan")).toBeVisible();
  await page.getByRole("link", { name: "Noter un trade" }).click();
  await expect(page).toHaveURL(/\/app$/);
});

test("CA-10 : le bilan de trois trades à +20, −10 et +30", async ({ page }) => {
  await signUp(page, "Hana");
  for (const result of [20, -10, 30]) await addTrade(page, worth(result));
  await page.goto("/app/bilan");
  await expect(page.getByTestId("nombre")).toHaveText("3");
  await expect(page.getByTestId("total")).toHaveText("+40,00");
  await expect(page.getByTestId("taux")).toHaveText("67 %");
  await expect(page.getByTestId("gain-moyen")).toHaveText("+25,00");
  await expect(page.getByTestId("perte-moyenne")).toHaveText("−10,00");
  await expect(page.getByTestId("rapport")).toHaveText("2,50");
  await expect(page.getByText("Rapport gain/perte : gain moyen divisé par perte moyenne.")).toBeVisible();
  await expect(page.getByText("Montants supposés dans une même monnaie, frais déduits quand vous les avez saisis.")).toBeVisible();
});

test("CA-10 : sans trade perdant, la perte moyenne et le rapport affichent un tiret", async ({ page }) => {
  await signUp(page, "Hugo");
  for (const result of [20, 30]) await addTrade(page, worth(result));
  await page.goto("/app/bilan");
  await expect(page.getByTestId("gain-moyen")).toHaveText("+25,00");
  await expect(page.getByTestId("perte-moyenne")).toHaveText("—");
  await expect(page.getByTestId("rapport")).toHaveText("—");
});

test("CA-10 : sans trade gagnant, le gain moyen et le rapport affichent un tiret", async ({ page }) => {
  await signUp(page, "Inès");
  await addTrade(page, worth(-10));
  await page.goto("/app/bilan");
  await expect(page.getByTestId("gain-moyen")).toHaveText("—");
  await expect(page.getByTestId("perte-moyenne")).toHaveText("−10,00");
  await expect(page.getByTestId("rapport")).toHaveText("—");
});

test("CA-11 : le bilan donne le résultat des trades par erreur notée", async ({ page }) => {
  await signUp(page, "Igor");
  await addTrade(page, worth(-10, { mistake: "Pas de plan" }));
  await addTrade(page, worth(-5, { mistake: "Pas de plan" }));
  await addTrade(page, worth(20));
  await expect(page.locator("[data-testid=trade-erreur]:visible")).toHaveCount(2);

  await page.goto("/app/bilan");
  await expect(page.getByRole("heading", { name: "Résultat de vos trades, par erreur notée", exact: true })).toBeVisible();
  const ligne = (id: string) => page.getByTestId(`erreur-${id}`).locator("th, td");
  await expect(ligne("pas-de-plan")).toHaveText(["Pas de plan", "2", "−15,00"]);
  await expect(ligne("aucune")).toHaveText(["Sans erreur notée", "1", "+20,00"]);
  // Les erreurs jamais commises n'encombrent pas le tableau.
  await expect(page.getByTestId("erreur-emotion")).toHaveCount(0);
});

test("CA-14 : sans session, les pages du journal renvoient à la connexion", async ({ page }) => {
  for (const path of ["/app", "/app/bilan", "/app/trades/00000000-0000-4000-8000-000000000000"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/connexion$/);
  }
});

test("la raison et la paire sont affichées comme du texte, jamais interprétées", async ({ page }) => {
  await signUp(page, "Jules");
  await addTrade(page, { pair: `<img src=x>`, reason: `<script>document.title='pirate'</script>` });
  await expect(trades(page).first()).toContainText("<IMG SRC=X>");
  await page.getByRole("link", { name: /Modifier/ }).click();
  await formReady(page);
  await expect(champ(page, "Raison de l'entrée")).toHaveValue(`<script>document.title='pirate'</script>`);
  await expect(page).not.toHaveTitle("pirate");
});

test("la date proposée par défaut est celle du jour", async ({ page }) => {
  await signUp(page, "Kim");
  await formReady(page);
  const today = await page.evaluate(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  });
  await expect(champ(page, "Date de clôture")).toHaveValue(today);
  await addTrade(page);
  const [y, m, d] = today.split("-");
  await expect(trades(page).first()).toContainText(`${d}/${m}/${y}`);
  // Après un ajout, la date revient à aujourd'hui pour le trade suivant.
  await expect(champ(page, "Date de clôture")).toHaveValue(today);
});

test("les libellés des prix ne portent aucun symbole de monnaie", async ({ page }) => {
  await signUp(page, "Léa");
  await formReady(page);
  const labels = await page.locator("form:visible label").allInnerTexts();
  expect(labels.some((l) => l.startsWith("Prix d'entrée"))).toBe(true);
  expect(labels.some((l) => l.startsWith("Prix de sortie"))).toBe(true);
  expect(labels.join(" ")).not.toMatch(/[€$£]|USD|EUR/);
});

test("des montants énormes ne cassent ni la liste ni le bilan sur un écran de 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signUp(page, "Max");
  const max = "999999999999.99999999";
  await addTrade(page, { pair: "W".repeat(20), entry: max, exit: "1", quantity: max });
  await addTrade(page, { pair: "M".repeat(20), side: "Vente", entry: max, exit: "0.00000001", quantity: max });
  await addTrade(page, { pair: "BTC/USDT" });

  const deborde = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  /** Aucun élément visible ne dépasse du bord droit de l'écran. */
  const horsEcran = () =>
    page.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).length);

  // Le résultat est juste, au chiffre près, et la colonne paire / sens / date reste lisible.
  await expect(resultat(page).nth(1)).toHaveText("+999\u202f999\u202f999\u202f999\u202f999\u202f999\u202f970\u202f000,00");
  await expect(resultat(page).nth(2)).toHaveText("−999\u202f999\u202f999\u202f998\u202f999\u202f999\u202f980\u202f000,00");
  expect(await deborde()).toBe(false);
  expect(await horsEcran()).toBe(0);
  for (const ligne of await trades(page).all()) {
    const infos = await ligne.locator("div").first().boundingBox();
    expect(infos!.width).toBeGreaterThan(180);
    expect((await ligne.boundingBox())!.height).toBeLessThan(260);
  }

  await page.goto("/app/bilan");
  // Le contenu arrive en flux, d'abord masqué : on ne mesure qu'une fois réellement affiché.
  await expect(page.getByTestId("nombre")).toBeVisible();
  await expect(page.getByTestId("nombre")).toHaveText("3");
  await expect(page.getByTestId("erreur-aucune")).toBeVisible();
  expect(await deborde()).toBe(false);
  expect(await horsEcran()).toBe(0);
  // Dans le tableau, le nombre de trades et le résultat ne se touchent pas.
  const cellules = page.getByTestId("erreur-aucune").locator("td");
  const [nombre, total] = [await cellules.nth(0).boundingBox(), await cellules.nth(1).locator("span").boundingBox()];
  expect(total!.x - (nombre!.x + nombre!.width)).toBeGreaterThanOrEqual(8);

  // Un grand nombre passe à la ligne entre deux groupes de milliers, jamais au milieu d'un groupe,
  // et le sens du trade n'est jamais coupé en deux.
  /** Texte de chaque ligne affichée, pour chaque élément du sélecteur. */
  const lignes = (selecteur: string) =>
    page.evaluate((selector) => {
      return [...document.querySelectorAll(selector)].map((element) => {
        const range = document.createRange();
        const tops = new Map<number, string>();
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          for (let i = 0; i < node.textContent!.length; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const top = Math.round(range.getBoundingClientRect().top);
            tops.set(top, (tops.get(top) ?? "") + node.textContent![i]);
          }
        }
        return [...tops.values()];
      });
    }, selecteur);

  const cartes = await lignes("main dd span, main td span");
  // Dans les cartes étroites du bilan, les grands nombres tiennent sur plusieurs lignes…
  expect(cartes.some((nombre) => nombre.length > 1)).toBe(true);
  // … et chaque ligne est faite de groupes entiers de trois chiffres.
  for (const ligne of cartes.flat()) expect(ligne.trim()).toMatch(/^[+−]?\d{1,3}(\u202f\d{3})*(,\d{2})?( %)?$/);

  await page.goto("/app");
  await formReady(page);
  expect((await lignes("[data-testid=sens]")).map((sens) => sens.length)).toEqual([1, 1, 1]);
  for (const ligne of (await lignes("[data-testid=resultat]")).flat()) expect(ligne.trim()).toMatch(/^[+−]?\d{1,3}(\u202f\d{3})*(,\d{2})?$/);
});

test("CA-15 : les frais sont déduits du résultat ; vides ils valent zéro ; négatifs ou mal formés ils sont refusés", async ({ page }) => {
  await signUp(page, "Fred");
  // +2,00 brut, 2,40 de frais : le trade est perdant.
  await addTrade(page, { entry: "100", exit: "101", quantity: "2", fees: "2,40" });
  await expect(resultat(page).first()).toHaveText("−0,40");
  await page.goto("/app/bilan");
  await expect(page.getByTestId("total")).toHaveText("−0,40");
  await expect(page.getByTestId("taux")).toHaveText("0 %");
  await expect(page.getByTestId("perte-moyenne")).toHaveText("−0,40");

  // Le même trade sans frais saisis.
  await page.goto("/app");
  await addTrade(page, { entry: "100", exit: "101", quantity: "2" });
  await expect(resultat(page).first()).toHaveText("+2,00");

  for (const fees of ["-1", "abc"]) {
    await fillTrade(page, { pair: "ETH/EUR", fees });
    await page.getByRole("button", { name: "Ajouter" }).click();
    await expect(erreur(page, "fees")).toHaveText("Les frais doivent être un nombre positif ou nul (8 décimales au plus).");
    await expect(champ(page, "Frais payés")).toHaveAttribute("aria-invalid", "true");
    await expect(champ(page, "Paire")).toHaveValue("ETH/EUR");
    await expect(champ(page, "Frais payés")).toHaveValue(fees);
    await expect(trades(page)).toHaveCount(2);
  }
  // Une vente à découvert paie aussi ses frais.
  await addTrade(page, { side: "Vente", entry: "100", exit: "90", quantity: "1", fees: "0.5" });
  await expect(resultat(page).first()).toHaveText("+9,50");
});

test("rouvrir un trade déjà modifié montre les valeurs enregistrées, pas la saisie précédente", async ({ page }) => {
  await signUp(page, "Zoé");
  await addTrade(page, { pair: "ZZ/EUR", fees: "1" });
  await page.getByRole("link", { name: "Modifier ZZ/EUR" }).click();
  await expect(page).toHaveURL(/\/app\/trades\//);
  await formReady(page);
  await expect(champ(page, "Frais payés")).toHaveValue("1");
  await champ(page, "Prix de sortie").fill("150");
  await champ(page, "Frais payés").fill("");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(resultat(page)).toHaveText("+100,00");

  await page.getByRole("link", { name: "Modifier ZZ/EUR" }).click();
  await expect(page).toHaveURL(/\/app\/trades\//);
  await formReady(page);
  await expect(champ(page, "Prix de sortie")).toHaveValue("150");
  await expect(champ(page, "Frais payés")).toHaveValue("");
  // Une saisie abandonnée ne revient pas non plus à la visite suivante.
  await champ(page, "Prix de sortie").fill("999");
  await page.getByRole("link", { name: "Annuler" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.getByRole("link", { name: "Modifier ZZ/EUR" }).click();
  await expect(page).toHaveURL(/\/app\/trades\//);
  await formReady(page);
  await expect(champ(page, "Prix de sortie")).toHaveValue("150");
});

test("une saisie abandonnée par retour arrière, ou refusée puis annulée, ne revient pas à la réouverture", async ({ page }) => {
  await signUp(page, "Yann");
  await addTrade(page, { pair: "YY/EUR" });
  const ouvrir = async () => {
    await page.getByRole("link", { name: "Modifier YY/EUR" }).click();
    await expect(page).toHaveURL(/\/app\/trades\//);
    await formReady(page);
  };

  // Retour arrière du navigateur au milieu d'une saisie.
  await ouvrir();
  await champ(page, "Prix de sortie").fill("999");
  await page.goBack();
  await expect(page).toHaveURL(/\/app$/);
  await ouvrir();
  await expect(champ(page, "Prix de sortie")).toHaveValue("110");

  // Saisie refusée par le serveur, puis abandonnée.
  await champ(page, "Prix de sortie").fill("0");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(erreur(page, "exitPrice")).toBeVisible();
  await page.getByRole("link", { name: "Annuler" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await ouvrir();
  await expect(champ(page, "Prix de sortie")).toHaveValue("110");
  await expect(erreur(page, "exitPrice")).toHaveCount(0);
});

test("après une sortie complète de l'app puis un retour arrière, le formulaire de modification montre les valeurs enregistrées", async ({ page }) => {
  await signUp(page, "Xavier");
  await addTrade(page, { pair: "XX/EUR", date: "2026-01-15" });
  // Une saisie laissée dans le formulaire d'ajout ne doit pas se retrouver dans le formulaire de modification.
  await champ(page, "Date de clôture").fill("2026-02-02");
  await champ(page, "Sens de la position").selectOption("vente");
  await page.getByRole("link", { name: "Modifier XX/EUR" }).click();
  await expect(page).toHaveURL(/\/app\/trades\//);
  await formReady(page);
  const enregistrees = async () => {
    await expect(champ(page, "Paire")).toHaveValue("XX/EUR");
    await expect(champ(page, "Sens de la position")).toHaveValue("achat");
    await expect(champ(page, "Prix de sortie")).toHaveValue("110");
    await expect(champ(page, "Date de clôture")).toHaveValue("2026-01-15");
    await expect(champ(page, "Erreur commise")).toHaveValue("aucune");
  };
  await enregistrees();

  // Navigation complète (adresse tapée, favori, autre site), puis bouton Précédent : le navigateur restaure la page.
  await page.goto("about:blank");
  await page.goBack();
  await formReady(page);
  await enregistrees();

  // Même chose après une saisie abandonnée.
  await champ(page, "Date de clôture").fill("2026-03-03");
  await champ(page, "Sens de la position").selectOption("vente");
  await champ(page, "Erreur commise").selectOption({ index: 1 });
  await champ(page, "Prix de sortie").fill("999");
  await page.goto("about:blank");
  await page.goBack();
  await formReady(page);
  await enregistrees();
});
