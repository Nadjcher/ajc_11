import { formatLongDay } from "../src/features/invoices/format";
import { reminder } from "../src/features/invoices/reminder";
import { addInvoice, champ, day, encaisser, erreur, expect, facture, factures, fillInvoice, formReady, late, newClient, plain, signUp, spaced, test, total } from "./helpers";

type Page = import("@playwright/test").Page;
const VIDE = "Aucune facture pour l'instant";
const statut = (page: Page, number: string) => facture(page, number).getByTestId("statut");
const retard = (page: Page, number: string) => facture(page, number).getByTestId("retard");
const texte = (page: Page) => page.locator("[data-testid=texte]:visible");
const objet = (page: Page) => page.locator("[data-testid=objet]:visible");
const relance = (page: Page) => page.locator("[data-testid=relance][data-ready=true]:visible");
const relanceReady = (page: Page) => expect(relance(page)).toBeVisible();
const ton = (page: Page, name: string) => relance(page).getByRole("radio", { name });
const filtre = (page: Page, name: string) => page.getByRole("navigation", { name: "Filtrer par statut" }).getByRole("link", { name, exact: true });
const numeros = async (page: Page) => (await factures(page).getByTestId("numero").allTextContents());
const idDe = async (page: Page, number: string) => (await page.getByRole("link", { name: `Modifier la facture ${number}` }).getAttribute("href"))!.split("/").pop()!;

test("CA-1 : sans facture, la liste est vide et les deux totaux sont à zéro", async ({ page }) => {
  await signUp(page, "Ada");
  await expect(page.getByText(VIDE)).toBeVisible();
  await expect(total(page, "attente")).toHaveText(spaced("0,00 €"));
  await expect(total(page, "retard")).toHaveText(spaced("0,00 €"));
});

test("CA-2 : une facture à échéance dans 30 jours apparaît « En attente » et entre dans le total en attente", async ({ page }) => {
  await signUp(page, "Basile");
  await addInvoice(page, { client: "Atelier Nord", number: "F-2026-014", amount: "1200", issued: day(), due: day(30) });

  const row = facture(page, "F-2026-014");
  await expect(row).toContainText("Atelier Nord");
  await expect(row.getByTestId("montant")).toHaveText(spaced("1 200,00 €"));
  await expect(statut(page, "F-2026-014")).toHaveText("En attente");
  await expect(retard(page, "F-2026-014")).toHaveCount(0);
  await expect(total(page, "attente")).toHaveText(spaced("1 200,00 €"));
  await expect(total(page, "retard")).toHaveText(spaced("0,00 €"));
  // Le formulaire est prêt pour la facture suivante.
  await expect(champ(page, "Client")).toHaveValue("");
  await expect(champ(page, "Date d'émission")).toHaveValue(day());
});

test("CA-3 : une facture échue il y a 12 jours est « En retard » de 12 jours ; une facture qui échoit aujourd'hui est « En attente »", async ({ page }) => {
  await signUp(page, "Chloé");
  await addInvoice(page, { number: "RETARD-12", amount: "450,50", issued: day(-42), due: day(-12) });
  await expect(statut(page, "RETARD-12")).toHaveText("En retard");
  await expect(retard(page, "RETARD-12")).toHaveText("12 jours de retard");
  await expect(total(page, "retard")).toHaveText(spaced("450,50 €"));
  await expect(total(page, "attente")).toHaveText(spaced("0,00 €"));

  await addInvoice(page, { number: "ECHOIT-AUJOURDHUI", amount: "80", issued: day(-30), due: day() });
  await expect(statut(page, "ECHOIT-AUJOURDHUI")).toHaveText("En attente");
  await expect(total(page, "attente")).toHaveText(spaced("80,00 €"));
  await expect(total(page, "retard")).toHaveText(spaced("450,50 €"));

  await addInvoice(page, { number: "ECHUE-HIER", amount: "10", issued: day(-30), due: day(-1) });
  await expect(retard(page, "ECHUE-HIER")).toHaveText("1 jour de retard");
});

test("CA-4 : une saisie invalide affiche l'erreur, marque le champ, n'ajoute rien et conserve le reste", async ({ page }) => {
  await signUp(page, "Denis");

  // Client vide
  await fillInvoice(page, { client: "", number: "F-4", amount: "300" });
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(erreur(page, "client")).toHaveText("Le client est obligatoire.");
  await expect(champ(page, "Client")).toHaveAttribute("aria-invalid", "true");
  await expect(champ(page, "Client")).toHaveAttribute("aria-describedby", "erreur-client");
  await expect(champ(page, "Montant")).not.toHaveAttribute("aria-invalid", "true");
  await expect(champ(page, "Numéro de facture")).toHaveValue("F-4");
  await expect(champ(page, "Montant")).toHaveValue("300");
  await expect(champ(page, "Date d'échéance")).toHaveValue(day(30));
  await expect(factures(page)).toHaveCount(0);

  // Montant à zéro
  await fillInvoice(page, { client: "Atelier Nord", number: "F-4", amount: "0" });
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(erreur(page, "amount")).toHaveText("Le montant doit être supérieur à zéro.");
  await expect(champ(page, "Montant")).toHaveAttribute("aria-invalid", "true");
  await expect(erreur(page, "client")).toHaveCount(0);
  await expect(champ(page, "Client")).toHaveValue("Atelier Nord");
  await expect(factures(page)).toHaveCount(0);

  // Échéance antérieure à la date d'émission
  await fillInvoice(page, { client: "Atelier Nord", number: "F-4", amount: "300", issued: day(-5), due: day(-6) });
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(erreur(page, "dueOn")).toHaveText("La date d'échéance ne peut pas précéder la date d'émission.");
  await expect(champ(page, "Date d'échéance")).toHaveAttribute("aria-invalid", "true");
  await expect(champ(page, "Date d'émission")).toHaveValue(day(-5));
  await expect(factures(page)).toHaveCount(0);
  await expect(page.getByText(VIDE)).toBeVisible();

  // Date d'émission dans le futur
  await fillInvoice(page, { issued: day(1), due: day(30) });
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(erreur(page, "issuedOn")).toHaveText("La date d'émission ne peut pas être dans le futur.");
  await expect(factures(page)).toHaveCount(0);

  // Une fois corrigée, la facture s'enregistre.
  await addInvoice(page, { number: "F-4", amount: "300" });
  await expect(erreur(page, "issuedOn")).toHaveCount(0);
});

test("CA-5 : marquer une facture en retard encaissée la sort du total en retard ; une date de paiement future est refusée, une date antérieure à l'émission acceptée", async ({ page }) => {
  await signUp(page, "Émile");
  await addInvoice(page, late(12, { number: "F-5", amount: "450,50" }));
  await expect(total(page, "retard")).toHaveText(spaced("450,50 €"));

  // Dans le futur
  await encaisser(page, "F-5", day(1));
  await expect(page.locator("[data-testid=erreur-paiement]:visible")).toHaveText("La date de paiement ne peut pas être dans le futur.");
  await expect(facture(page, "F-5").getByLabel("Date de paiement")).toHaveAttribute("aria-invalid", "true");
  await page.reload();
  await expect(statut(page, "F-5")).toHaveText("En retard");
  await expect(total(page, "retard")).toHaveText(spaced("450,50 €"));

  // Payée avant d'être facturée (paiement à la commande) : acceptée.
  await addInvoice(page, { number: "ACQUIT-1", amount: "80", issued: day(-5), due: day(25) });
  await encaisser(page, "ACQUIT-1", day(-20));
  await expect(statut(page, "ACQUIT-1")).toHaveText("Encaissée");

  // Aujourd'hui, la date proposée par défaut
  await encaisser(page, "F-5");
  await expect(statut(page, "F-5")).toHaveText("Encaissée");
  await expect(retard(page, "F-5")).toHaveCount(0);
  await expect(total(page, "retard")).toHaveText(spaced("0,00 €"));
  await expect(total(page, "attente")).toHaveText(spaced("0,00 €"));
  await expect(facture(page, "F-5").getByRole("button", { name: "Encaisser" })).toHaveCount(0);
  await expect(facture(page, "F-5").getByRole("link", { name: "Relancer" })).toHaveCount(0);
});

test("CA-6 : modifier l'échéance change le statut ; supprimer retire la facture de la liste et des totaux", async ({ page }) => {
  await signUp(page, "Flora");
  await addInvoice(page, { number: "F-6", amount: "200", issued: day(-10), due: day(20) });
  await expect(statut(page, "F-6")).toHaveText("En attente");

  await page.getByRole("link", { name: "Modifier la facture F-6" }).click();
  await expect(page).toHaveURL(/\/app\/factures\/[0-9a-f-]{36}$/);
  await formReady(page);
  await expect(champ(page, "Client")).toHaveValue("Atelier Nord");
  await expect(champ(page, "Montant")).toHaveValue("200,00");
  await expect(champ(page, /Date de paiement/)).toHaveValue("");
  await champ(page, "Date d'échéance").fill(day(-3));
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(statut(page, "F-6")).toHaveText("En retard");
  await expect(retard(page, "F-6")).toHaveText("3 jours de retard");
  await expect(total(page, "retard")).toHaveText(spaced("200,00 €"));

  // Une modification invalide n'enregistre rien et garde la saisie.
  await page.getByRole("link", { name: "Modifier la facture F-6" }).click();
  await expect(page).toHaveURL(/\/app\/factures\/[0-9a-f-]{36}$/);
  await formReady(page);
  await expect(champ(page, "Date d'échéance")).toHaveValue(day(-3));
  await champ(page, "Montant").fill("abc");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(erreur(page, "amount")).toContainText("doit être un nombre");
  await expect(champ(page, "Montant")).toHaveValue("abc");
  await page.getByRole("link", { name: "Annuler" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(statut(page, "F-6")).toHaveText("En retard");
  await expect(facture(page, "F-6").getByTestId("montant")).toHaveText(spaced("200,00 €"));

  // Suppression en deux temps : annuler ne supprime rien.
  await page.getByRole("button", { name: "Supprimer la facture F-6" }).click();
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(factures(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Supprimer la facture F-6" }).click();
  await page.getByRole("button", { name: "Confirmer la suppression" }).click();
  await expect(factures(page)).toHaveCount(0);
  await expect(page.getByText(VIDE)).toBeVisible();
  await expect(total(page, "retard")).toHaveText(spaced("0,00 €"));
});

test("un encaissement saisi par erreur s'annule en vidant la date de paiement", async ({ page }) => {
  await signUp(page, "Gaël");
  await addInvoice(page, late(5, { number: "F-ERR", amount: "70" }));
  await encaisser(page, "F-ERR");
  await expect(statut(page, "F-ERR")).toHaveText("Encaissée");

  await page.getByRole("link", { name: "Modifier la facture F-ERR" }).click();
  await expect(page).toHaveURL(/\/app\/factures\/[0-9a-f-]{36}$/);
  await formReady(page);
  await expect(champ(page, /Date de paiement/)).toHaveValue(day());
  await champ(page, /Date de paiement/).fill("");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(statut(page, "F-ERR")).toHaveText("En retard");
  await expect(total(page, "retard")).toHaveText(spaced("70,00 €"));
});

test("CA-7 : le filtre par statut ne liste que les factures de ce statut, et l'adresse le porte", async ({ page }) => {
  await signUp(page, "Hugo");
  await addInvoice(page, { number: "ATTENTE-A" });
  await addInvoice(page, late(4, { number: "RETARD-B" }));
  await addInvoice(page, late(9, { number: "PAYEE-C" }));
  await encaisser(page, "PAYEE-C");
  await expect(statut(page, "PAYEE-C")).toHaveText("Encaissée");

  await filtre(page, "En retard").click();
  await expect(page).toHaveURL(/\/app\?statut=retard$/);
  await expect(factures(page)).toHaveCount(1);
  expect(await numeros(page)).toEqual(["RETARD-B"]);
  await expect(filtre(page, "En retard")).toHaveAttribute("aria-current", "page");
  // La page filtrée se recharge telle quelle.
  await page.reload();
  await expect(factures(page)).toHaveCount(1);
  expect(await numeros(page)).toEqual(["RETARD-B"]);

  await filtre(page, "Encaissées").click();
  await expect(page).toHaveURL(/\/app\?statut=encaissee$/);
  await expect(factures(page)).toHaveCount(1);
  expect(await numeros(page)).toEqual(["PAYEE-C"]);

  await filtre(page, "En attente").click();
  await expect(page).toHaveURL(/\/app\?statut=attente$/);
  await expect(factures(page)).toHaveCount(1);
  expect(await numeros(page)).toEqual(["ATTENTE-A"]);

  await filtre(page, "Toutes").click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(factures(page)).toHaveCount(3);
  // La facture en retard en tête, l'encaissée en dernier.
  expect(await numeros(page)).toEqual(["RETARD-B", "ATTENTE-A", "PAYEE-C"]);

  // Une valeur inconnue affiche tout.
  await page.goto("/app?statut=nimporte");
  await expect(factures(page)).toHaveCount(3);
});

test("un filtre sans résultat le dit, sans prétendre que le compte est vide", async ({ page }) => {
  await signUp(page, "Inès");
  await addInvoice(page, { number: "SEULE" });
  await filtre(page, "En retard").click();
  await expect(page.locator("[data-testid=vide]:visible")).toHaveText("Aucune facture dans ce statut.");
  await expect(page.getByText(VIDE)).toHaveCount(0);
});

test("CA-8 : les totaux additionnent en attente et en retard séparément, sans les encaissées, quel que soit le filtre", async ({ page }) => {
  await signUp(page, "Jade");
  await addInvoice(page, { number: "A1", amount: "1000" });
  await addInvoice(page, { number: "A2", amount: "250,25" });
  await addInvoice(page, late(3, { number: "R1", amount: "300" }));
  await addInvoice(page, late(20, { number: "R2", amount: "99,99" }));
  await addInvoice(page, late(2, { number: "P1", amount: "5000" }));
  await encaisser(page, "P1");
  await expect(statut(page, "P1")).toHaveText("Encaissée");

  for (const name of ["Toutes", "En attente", "En retard", "Encaissées"]) {
    await filtre(page, name).click();
    await expect(filtre(page, name)).toHaveAttribute("aria-current", "page");
    await expect(total(page, "attente")).toHaveText(spaced("1 250,25 €"));
    await expect(total(page, "retard")).toHaveText(spaced("399,99 €"));
  }
});

test("CA-9 : le rappel courtois est le modèle de la spec, rempli avec la facture, et ne change pas au rechargement", async ({ page }) => {
  await signUp(page, "Camille Roux");
  await addInvoice(page, late(12, { client: "Atelier Nord", number: "F-2026-014", amount: "1200" }));
  await page.getByRole("link", { name: "Relancer la facture F-2026-014" }).click();
  await expect(page).toHaveURL(/\/app\/factures\/[0-9a-f-]{36}\/relance$/);
  await relanceReady(page);

  await expect(ton(page, "Rappel courtois")).toBeChecked();
  const rappel = page.locator("[data-testid=rappel]:visible");
  await expect(rappel).toContainText("Atelier Nord");
  await expect(rappel).toContainText("F-2026-014");
  await expect(rappel).toContainText("12 jours de retard");
  await expect(page.getByText("Ce texte est un modèle de courrier. Ce n'est pas une mise en demeure formelle et il ne remplace pas un conseil juridique.")).toBeVisible();
  await expect(page.locator("[data-testid=piece-jointe]:visible")).toHaveText("Pensez à joindre la facture.");
  // 12 jours de retard : pas de conseil sur le ton.
  await expect(page.getByTestId("conseil-ton")).toHaveCount(0);

  await expect(objet(page)).toHaveValue("Facture F-2026-014 — Camille Roux — rappel d'échéance");
  const attendu = [
    "Bonjour,",
    "",
    `Sauf erreur de ma part, je n'ai pas encore reçu le règlement de la facture F-2026-014, d'un montant de 1 200,00 €, arrivée à échéance le ${formatLongDay(day(-12))}. Vous la trouverez en pièce jointe.`,
    "",
    "Il s'agit sans doute d'un simple oubli : pourriez-vous m'indiquer la date à laquelle le paiement est prévu ?",
    "",
    "Si votre règlement a été émis entre-temps, merci de ne pas tenir compte de ce message.",
    "",
    "Bien cordialement,",
    "Camille Roux",
  ].join("\n");
  const affiche = await texte(page).inputValue();
  expect(plain(affiche)).toBe(attendu);
  // Le nom donné au client reste un libellé interne : il n'est pas dans le message.
  expect(affiche).not.toContain("Atelier Nord");

  await page.reload();
  await relanceReady(page);
  expect(await texte(page).inputValue()).toBe(affiche);
});

test("CA-10 : la relance ferme donne un délai et le retard en jours ; l'objet et le message se copient séparément", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signUp(page, "Camille Roux");
  await addInvoice(page, late(12, { client: "Atelier Nord", number: "F-2026-014", amount: "1200" }));
  await addInvoice(page, late(1, { client: "Studio Sud", number: "HIER-1", amount: "90" }));

  await page.getByRole("link", { name: "Relancer la facture F-2026-014" }).click();
  await relanceReady(page);
  await ton(page, "Relance ferme").check();
  const sujet = `Facture F-2026-014 — Camille Roux — impayée, échue le ${formatLongDay(day(-12))}`;
  const attendu = [
    "Bonjour,",
    "",
    `La facture F-2026-014, d'un montant de 1 200,00 €, était payable le ${formatLongDay(day(-12))}. À ce jour, elle reste impayée, avec 12 jours de retard. Vous la trouverez de nouveau en pièce jointe.`,
    "",
    "Je vous remercie de procéder à son règlement sous huit jours. Si un élément bloque le paiement (facture non reçue, référence manquante, désaccord sur la prestation), merci de me l'indiquer par retour afin que nous le réglions sans attendre.",
    "",
    "Cordialement,",
    "Camille Roux",
  ].join("\n");
  await expect.poll(async () => plain(await texte(page).inputValue())).toBe(attendu);
  await expect.poll(async () => plain(await objet(page).inputValue())).toBe(sujet);

  // Deux boutons : l'objet ne finit pas dans le corps du message.
  await page.getByRole("button", { name: "Copier le message" }).click();
  await expect(page.getByRole("button", { name: "Copié" })).toBeVisible();
  expect(plain(await page.evaluate(() => navigator.clipboard.readText()))).toBe(attendu);
  await page.getByRole("button", { name: "Copier l'objet" }).click();
  await expect(page.getByText("L'objet est dans votre presse-papiers.")).toBeVisible();
  expect(plain(await page.evaluate(() => navigator.clipboard.readText()))).toBe(sujet);
  // Revenir au ton courtois change le texte aussitôt.
  await ton(page, "Rappel courtois").check();
  await expect.poll(async () => objet(page).inputValue()).toContain("rappel d'échéance");
  await expect.poll(async () => texte(page).inputValue()).toContain("simple oubli");

  // Un seul jour de retard : singulier, et le conseil sur le ton s'affiche.
  await page.getByRole("link", { name: "Retour à mes factures" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await page.getByRole("link", { name: "Relancer la facture HIER-1" }).click();
  await expect(page.locator("[data-testid=rappel]:visible")).toContainText("HIER-1");
  await relanceReady(page);
  await expect(page.locator("[data-testid=conseil-ton]:visible")).toHaveText("Moins de 8 jours de retard : le rappel courtois suffit en général.");
  await ton(page, "Relance ferme").check();
  await expect.poll(async () => plain(await texte(page).inputValue())).toContain("avec 1 jour de retard.");
  // Le texte affiché est celui que compose le serveur, rien d'autre.
  const serveur = reminder("ferme", { number: "HIER-1", amount: "90.00", dueOn: day(-1) }, "Camille Roux", day());
  expect(await texte(page).inputValue()).toBe(serveur.body);
  expect(await objet(page).inputValue()).toBe(serveur.subject);
});

test("CA-11 : une facture qui n'est pas en retard ne propose pas de relance, même à son adresse directe", async ({ page }) => {
  await signUp(page, "Katia");
  await addInvoice(page, { number: "ATTENTE-K" });
  await addInvoice(page, late(6, { number: "PAYEE-K" }));
  const idPayee = await idDe(page, "PAYEE-K");
  const idAttente = await idDe(page, "ATTENTE-K");
  await encaisser(page, "PAYEE-K");
  await expect(statut(page, "PAYEE-K")).toHaveText("Encaissée");
  await expect(page.getByRole("link", { name: /Relancer/ })).toHaveCount(0);

  for (const id of [idAttente, idPayee]) {
    await page.goto(`/app/factures/${id}/relance`);
    await expect(page.locator("[data-testid=pas-en-retard]:visible")).toHaveText("Cette facture n'est pas en retard : rien à relancer.");
    await expect(texte(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Copier/ })).toHaveCount(0);
  }
});

test("CA-12 : un autre utilisateur ne voit pas la facture, ni dans sa liste, ni dans ses totaux, ni à ses adresses ; un visiteur est renvoyé à la connexion", async ({ browser, page }) => {
  const alice = await newClient(browser);
  const bob = await newClient(browser);
  await signUp(alice, "Alice");
  await addInvoice(alice, late(8, { client: "Client Secret", number: "SECRET-1", amount: "777" }));
  const id = await idDe(alice, "SECRET-1");

  await signUp(bob, "Bob");
  await expect(bob.getByText(VIDE)).toBeVisible();
  await expect(bob.getByText("SECRET-1")).toHaveCount(0);
  await expect(total(bob, "retard")).toHaveText(spaced("0,00 €"));
  for (const path of [`/app/factures/${id}`, `/app/factures/${id}/relance`]) {
    await bob.goto(path);
    await expect(bob.getByText("Page introuvable")).toBeVisible();
    await expect(bob.getByText("Client Secret")).toHaveCount(0);
  }
  // Une adresse qui n'est pas un identifiant donne la même réponse.
  await bob.goto("/app/factures/nimporte-quoi/relance");
  await expect(bob.getByText("Page introuvable")).toBeVisible();

  // Sans session : la connexion, pour la liste comme pour chaque adresse de facture.
  for (const path of ["/app", "/app?statut=retard", `/app/factures/${id}`, `/app/factures/${id}/relance`]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/connexion$/);
  }
});

test("CA-13 : forger une demande de modification, d'encaissement ou de suppression ne touche pas la facture d'un autre", async ({ browser }) => {
  const alice = await newClient(browser);
  const bob = await newClient(browser);
  await signUp(alice, "Alice");
  await addInvoice(alice, late(8, { client: "Client d'Alice", number: "ALICE-1", amount: "777" }));
  const idAlice = await idDe(alice, "ALICE-1");
  const remplacer = (input: Element, id: string) => {
    (input as HTMLInputElement).value = id;
  };

  await signUp(bob, "Bob");
  await addInvoice(bob, late(3, { client: "Client de Bob", number: "BOB-1", amount: "50" }));

  // Modification : Bob remplace l'identifiant de son propre formulaire par celui de la facture d'Alice.
  await bob.getByRole("link", { name: "Modifier la facture BOB-1" }).click();
  await expect(bob).toHaveURL(/\/app\/factures\/[0-9a-f-]{36}$/);
  await formReady(bob);
  await bob.locator("form:visible input[name=id]").evaluate(remplacer, idAlice);
  await champ(bob, "Montant").fill("1");
  await bob.getByRole("button", { name: "Enregistrer" }).click();
  await expect(erreur(bob)).toHaveText(/introuvable/);

  // Encaissement : même manœuvre sur le formulaire d'encaissement.
  await bob.goto("/app");
  await facture(bob, "BOB-1").getByRole("button", { name: "Encaisser" }).click();
  await facture(bob, "BOB-1").locator("input[name=id]").evaluate(remplacer, idAlice);
  await facture(bob, "BOB-1").getByRole("button", { name: "Confirmer l'encaissement" }).click();
  await expect(bob.locator("[data-testid=erreur-paiement]:visible")).toHaveText(/introuvable/);

  // Suppression : même manœuvre sur le formulaire de confirmation.
  await bob.goto("/app");
  await bob.getByRole("button", { name: "Supprimer la facture BOB-1" }).click();
  await facture(bob, "BOB-1").locator("input[name=id]").evaluate(remplacer, idAlice);
  await bob.getByRole("button", { name: "Confirmer la suppression" }).click();
  await bob.waitForLoadState("networkidle");

  await alice.reload();
  await expect(factures(alice)).toHaveCount(1);
  await expect(facture(alice, "ALICE-1")).toContainText("Client d'Alice");
  await expect(facture(alice, "ALICE-1").getByTestId("montant")).toHaveText(spaced("777,00 €"));
  await expect(facture(alice, "ALICE-1").getByTestId("statut")).toHaveText("En retard");
  await expect(total(alice, "retard")).toHaveText(spaced("777,00 €"));
  // La facture de Bob n'a pas bougé non plus : les demandes forgées n'ont rien fait du tout.
  await bob.reload();
  await expect(factures(bob)).toHaveCount(1);
  await expect(facture(bob, "BOB-1").getByTestId("statut")).toHaveText("En retard");
  await expect(facture(bob, "BOB-1").getByTestId("montant")).toHaveText(spaced("50,00 €"));
});

test("le client et le numéro sont affichés comme du texte, jamais interprétés, y compris dans la relance", async ({ page }) => {
  await signUp(page, "Léo");
  await addInvoice(page, late(2, { client: `<img src=x onerror="document.title='pirate'">`, number: `<b>N°1</b>` }));
  await expect(factures(page).first()).toContainText(`<img src=x onerror="document.title='pirate'">`);
  await page.getByRole("link", { name: /Relancer/ }).click();
  await relanceReady(page);
  expect(await texte(page).inputValue()).toContain("facture <b>N°1</b>");
  expect(await objet(page).inputValue()).toContain("Facture <b>N°1</b>");
  await expect(page).not.toHaveTitle("pirate");
});

test("la liste, le formulaire et la relance tiennent sur un écran de 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signUp(page, "Mia");
  await addInvoice(page, late(400, { client: "Société Anonyme des Établissements Réunis du Grand Ouest", number: "FACTURE-2026-0000000000000000000000014", amount: "9999999,99" }));
  const deborde = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(await deborde()).toBe(false);
  await facture(page, "FACTURE-2026").getByRole("button", { name: "Encaisser" }).click();
  expect(await deborde()).toBe(false);
  await page.getByRole("link", { name: /Relancer/ }).click();
  await relanceReady(page);
  expect(await deborde()).toBe(false);
});

test("une saisie abandonnée dans le formulaire de modification ne revient pas à la réouverture", async ({ page }) => {
  await signUp(page, "Yann");
  await addInvoice(page, { number: "F-ABANDON", amount: "200", issued: day(-10), due: day(20) });
  const ouvrir = async () => {
    await page.getByRole("link", { name: "Modifier la facture F-ABANDON" }).click();
    await expect(page).toHaveURL(/\/app\/factures\/[0-9a-f-]{36}$/);
    await formReady(page);
  };

  await ouvrir();
  await champ(page, "Montant").fill("999");
  await page.getByRole("link", { name: "Annuler" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await ouvrir();
  await expect(champ(page, "Montant")).toHaveValue("200,00");

  // Retour arrière du navigateur au milieu d'une saisie.
  await champ(page, "Montant").fill("888");
  await page.goBack();
  await expect(page).toHaveURL(/\/app$/);
  await ouvrir();
  await expect(champ(page, "Montant")).toHaveValue("200,00");

  // Saisie refusée par le serveur, puis abandonnée : ni valeur ni message ne reviennent.
  await champ(page, "Montant").fill("0");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(erreur(page, "amount")).toBeVisible();
  await page.getByRole("link", { name: "Annuler" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await ouvrir();
  await expect(champ(page, "Montant")).toHaveValue("200,00");
  await expect(erreur(page, "amount")).toHaveCount(0);
});

test("après une sortie complète de l'app puis un retour arrière, le formulaire de modification montre les valeurs enregistrées", async ({ page }) => {
  await signUp(page, "Xavier");
  await addInvoice(page, { number: "F-RETOUR", amount: "200", issued: day(-10), due: day(20) });
  // Une saisie laissée dans le formulaire d'ajout ne doit pas se retrouver dans le formulaire de modification.
  await champ(page, /Date d'échéance/).fill(day(-3));
  await page.getByRole("link", { name: "Modifier la facture F-RETOUR" }).click();
  await expect(page).toHaveURL(/\/app\/factures\/[0-9a-f-]{36}$/);
  await formReady(page);
  const enregistrees = async () => {
    await expect(champ(page, "Client")).toHaveValue("Atelier Nord");
    await expect(champ(page, "Montant")).toHaveValue("200,00");
    await expect(champ(page, /Date d'émission/)).toHaveValue(day(-10));
    await expect(champ(page, /Date d'échéance/)).toHaveValue(day(20));
    await expect(champ(page, /Date de paiement/)).toHaveValue("");
  };
  await enregistrees();

  // Navigation complète (adresse tapée, favori, autre site), puis bouton Précédent : le navigateur restaure la page.
  await page.goto("about:blank");
  await page.goBack();
  await formReady(page);
  await enregistrees();

  // Même chose après une saisie abandonnée.
  await champ(page, /Date d'émission/).fill(day(-50));
  await champ(page, /Date d'échéance/).fill(day(-40));
  await champ(page, /Date de paiement/).fill(day(-1));
  await champ(page, "Client").fill("Abandonné");
  await page.goto("about:blank");
  await page.goBack();
  await formReady(page);
  await enregistrees();
});
