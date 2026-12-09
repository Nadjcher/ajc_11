<!-- Tour 3 -->
# QA journal-crypto — 2026-12-08
Verdict : LIVRABLE

Gate vert : `npm run gate` est passé de bout en bout (tous les pas OK, "GATE: VERT"). Aucun test en échec, donc rien à relancer.
Chaque critère a été rejoué par script Playwright sur un build de production, avec un vrai Postgres 16 (migrations appliquées, E2E_MODE=1, port 3200). Les scripts sont dans `/tmp/tmp.wsTOv3E6aD`.

| Critère | Résultat | Preuve |
|---|---|---|
| CA-1 | OK | Compte neuf sur /app : « Aucun trade pour l'instant. Notez le premier ci-dessus. » affiché, 0 trade. |
| CA-2 | OK | Achat « btc/usdt » 2 × 100→110 : ligne « BTC/USDT · Achat · 08/12/2026 », résultat « +20,00 ». |
| CA-3 | OK | Vente 2 × 100→110 : « −20,00 ». |
| CA-4 | OK | Paire « blanche », prix d'entrée 0, date 2999-01-01 : trois messages sous les bons champs (« La paire est obligatoire. », « Le prix d'entrée doit être supérieur à zéro. », « La date ne peut pas être dans le futur. »). Liste inchangée (2→2). Sortie 110, quantité 3 et raison conservées. |
| CA-5 | OK | Modification d'une vente (prix de sortie 110→95), enregistrement, retour sur /app : « +10,00 » dans la liste. Le formulaire était prérempli (110, ETH/USDT, vente). |
| CA-6 | OK | Annuler : 3 trades, rien supprimé. Confirmer : 2 trades, toujours 2 après rechargement. |
| CA-7 | OK | Bob ne voit pas SECRET/USDT dans sa liste, son bilan est vide, et l'adresse de modification d'Alice affiche « Page introuvable » sans aucune donnée. |
| CA-8 | OK | Les vraies requêtes serveur de Bob (modification, suppression) ont été rejouées avec l'identifiant du trade d'Alice. La modification répond « Ce trade est introuvable. ». Le trade d'Alice est inchangé (+20,00, SECRET/USDT toujours présent). |
| CA-9 | OK | Bilan vide : « Notez au moins un trade pour voir votre bilan. » avec le lien « Noter un trade », qui ramène sur /app. |
| CA-10 | OK | Trades +20, −10, +30 : 3 trades, +40,00, 67 %, +25,00, −10,00, et la mention « Montants supposés dans une même monnaie, hors frais. » est visible. |
| CA-11 | OK | « Pas de plan » : 2 trades, −15,00. « Sans erreur notée » : 1 trade, +20,00. |
| CA-12 | OK | Avec 20 trades, le 21ᵉ est refusé : « Le plan gratuit est limité à 20 trades. Passer au plan Pro », lien vers /app/abonnement, liste à 20 (aussi après rechargement). Une suppression ramène à 19, un ajout remonte à 20 (le 21ᵉ tenté juste après n'a pas été retesté en parallèle ici, mais le refus reste vérifié en CA-13). |
| CA-13 | OK | Paiement simulé : plan « Pro », 21ᵉ trade accepté (liste à 21). Après résiliation : plan « Gratuit », 21 trades toujours visibles, nouvel ajout refusé (liste à 21). |
| CA-14 | OK | Sans session, /app, /app/bilan et /app/trades/<id> redirigent vers /connexion (/app/abonnement aussi). Un cookie de session bidon est lui aussi renvoyé vers /connexion après un court délai. |

## Étape 3 : les tests e2e prouvent-ils les critères ?
J'ai lu `e2e/trades.spec.ts` et `e2e/abonnement.spec.ts`. Chaque CA-n a un test intitulé avec son identifiant, avec de vraies assertions sur le résultat visible (texte exact du résultat, nombre de lignes, messages d'erreur, valeurs conservées, redirections).
- CA-7 et CA-8 : la manœuvre est réaliste (identifiant remplacé dans le formulaire, puis vérification de l'état chez Alice et chez Bob).
- CA-12 et CA-13 : ils vérifient la limite côté serveur, le lien vers l'abonnement, la libération d'une place et la résiliation.
- Aucun test ne se contente de « la page se charge ». Je n'ai pas trouvé de test qui triche.
- Ce que les tests ne couvrent pas, et que j'ai donc fait moi-même : la concurrence sur le quota, la comparaison de la liste et du bilan au calcul exact sur valeurs extrêmes, et l'enregistrement d'un trade extrême sans rien changer.

## Étape 5 : code
- Aucun `TODO`, `FIXME` ni `console.log` dans `src/`, `e2e/` ni `scripts/`.
- Aucun secret en dur : `.env.example` ne contient que des valeurs vides, et il n'y a aucun fichier `.env` suivi par git.
- Pas de données factices en production : le paiement simulé et la boîte d'e-mails de test ne servent que si `devToolsEnabled` est vrai (E2E_MODE sur localhost), et la route `/api/dev/outbox` répond 404 sinon.

## Défauts
1. [mineur] Paire de 20 caractères sans espace coupée au milieu à 375 px. Étapes : noter une paire « WWWWWWWWWWWWWWWWWWWW » et ouvrir /app à 375 px. Attendu : un mot lisible. Observé : le mot passe à la ligne avec un « W » seul sur la 2ᵉ ligne. C'est un choix volontaire (`break-all`) pour éviter le débordement, et rien ne déborde.
2. [mineur] Le séparateur « · » se retrouve en début de ligne quand la paire est longue (emojis, ABCDEFGHIJKLMNOPQRST, SSSS…) à 375 px. Cosmétique.
3. [mineur] Prix « .5 » ou « 5. » refusés avec « doit être un nombre (8 décimales au plus) », et le même message sort pour plus de 12 chiffres avant la virgule. Il est peu explicite pour ce dernier cas.
4. [mineur] La page « introuvable » d'une modification répond en HTTP 200 au lieu de 404 (le contenu est bien « Page introuvable »). Aucune fuite : trade inexistant, trade d'un autre et identifiant mal formé donnent des réponses de même forme.

Aucun défaut bloquant ni majeur.

## Les trois angles

1. **Isolation entre comptes (IDOR)** : aucune faille trouvée.
   - Les requêtes serveur de modification et de suppression de Bob, rejouées avec l'identifiant du trade d'Alice, n'ont rien changé : la modification répond « introuvable » et la suppression est sans effet.
   - L'adresse de modification d'Alice, ouverte par Bob, donne « Page introuvable » sans aucune donnée d'Alice.
   - `/api/trades` et `/api/trades/<id>` n'existent pas (404). `/api/health` répond `ok`. `/api/billing/webhook` en GET répond 405. `/api/auth/list-sessions` ne renvoie que les sessions de l'appelant (appel authentifié, je n'ai pas vérifié ce qu'il renvoie pour un autre compte).

2. **Concurrence sur le quota de 20 trades** (vrai Postgres, requêtes serveur identiques rejouées en parallèle, comptage direct en base) :
   - 5 trades puis 40 ajouts parallèles : 20 en base.
   - 19 trades puis 30 ajouts parallèles : 20 en base.
   - 6 onglets cliquant « Ajouter » en même temps à 19 trades : 20 en base.
   - Suppressions et ajouts mêlés à 20 trades (10 suppressions et 25 ajouts, puis 3 rondes mêlées échantillonnées toutes les 30 ms) : maximum observé 20, final 20.
   - Le quota n'a jamais été dépassé.

3. **Valeurs limites de calcul** (17 trades à 375 px, comparés à un calcul exact en entiers) :
   - Cas testés : 999999999999,99999999 × 999999999999,99999999 (achat et vente), prix 0,00000001, prix très proches, arrondi à ±0,005, résultats à ±0,004, quantité maximale avec prix à 8 décimales, paire de 20 W, paire japonaise, arabe, 10 « ß » (devient 20 « S »), 10 emojis, saisie « 1 000 » et « 1 010,5 ».
   - Résultats : chaque ligne de la liste correspond au calcul exact (+0,01 / −0,01 pour ±0,005, 0,00 sans signe pour ±0,004 et pour les prix très proches).
   - Bilan : total +1 000 000 000 000 999 999 970 029,99, égal à la somme des résultats affichés dans la liste. Taux 59 % (10/17), gain moyen et perte moyenne conformes. Les lignes par erreur totalisent 17 trades et le même total.
   - Modifier chaque trade extrême et enregistrer sans rien changer laisse tous les résultats identiques.
   - Mise en page à 375 px, mesurée par script et vérifiée sur les captures `g-liste.png`, `g-bilan.png` et `g-edit.png` (la capture `g-edit.png` n'a été regardée que pour le trade ACHAT/GROS ; les deux autres pages de modification n'ont été vérifiées que par mesure) : aucun débordement horizontal, aucun élément chevauché ni hors écran, aucune colonne écrasée. Les grands nombres passent à la ligne entre groupes de milliers, et les cartes du bilan restent lisibles.

## Non couvert
- Le rejeu de requêtes forgées avec un octet nul dans la paire n'a pas été confirmé (mon remplacement dans le corps de la requête n'a probablement pas été appliqué) : NON VÉRIFIÉ. Le journal du serveur ne montre aucune erreur.
- Je n'ai pas relancé le parcours complet sur la base embarquée (PGlite) : le gate l'a fait via les tests e2e. Mes rejeux et la concurrence ont été faits uniquement sur Postgres.
- Stripe réel, e-mails réels (Resend) et limitation de débit par adresse cliente : non testés, ce sont des services simulés ici.
- Aucun navigateur autre que Chromium n'a été essayé. Je n'ai mesuré que 375 px et 1000 px.

Nettoyage : next-server et Postgres arrêtés (restent seulement des processus défunts), répertoire Postgres temporaire supprimé, `git status --short` vide, aucun fichier de `apps/` ni de `template/` modifié, ni commit ni push.

---

<!-- Tour 2 -->
# QA journal-crypto — 2026-12-08
Verdict : À CORRIGER

Raison formelle : `npm run gate` est ROUGE (règle de qa.md : verdict « À CORRIGER » immédiat). Les 14 critères ont quand même été rejoués par moi, par scripts Playwright, sur un vrai Postgres 16 (serveur `next start` sur le port 3200, E2E_MODE, une adresse x-forwarded-for distincte par contexte). Tous passent à l'écran.

Gate : toutes les étapes sont vertes jusqu'au build inclus (tests neutralisés, critères couverts, secrets, audit, types, lint, migrations, vitest+couverture, build). Seule l'étape « tests e2e » échoue : 40 réussis, 1 échec. Le test « des montants énormes ne cassent ni la liste ni le bilan sur un écran de 375 px » plante à `e2e/trades.spec.ts:265` (`TypeError: Cannot read properties of null (reading 'x')`, le `boundingBox` de la cellule du bilan est null). Je l'ai relancé seul deux fois : même échec à chaque fois. Cause non élucidée. Dans mes propres parcours à 375 px, le même tableau s'affiche sans débordement.

| Critère | Résultat | Preuve (observée pendant cette exécution) |
|---|---|---|
| CA-1 | OK | Nouveau compte sur `/app` : texte « Aucun trade pour l'instant » visible. |
| CA-2 | OK | Achat BTC/USDT, 100 → 110, quantité 2 : ligne affichée avec « +20,00 ». |
| CA-3 | OK | Vente 100 → 110, quantité 2 : ligne ETH/USDT (saisie en minuscules, affichée en majuscules) avec « −20,00 ». |
| CA-4 | OK | Paire vide, entrée 0 et date 2999-01-01 : trois messages sous les bons champs (« La paire est obligatoire. », « Le prix d'entrée doit être supérieur à zéro. », « La date ne peut pas être dans le futur. »). Aucune ligne ajoutée. Prix de sortie 55, quantité 3, raison, date et entrée 0 conservés dans le formulaire. |
| CA-5 | OK | Modification du prix de sortie 110 → 90 sur la vente : retour à `/app` et la liste affiche « +20,00 ». Le formulaire de modification était prérempli. Le lien Annuler ramène à `/app`. |
| CA-6 | OK | Clic sur Supprimer : le trade reste, « Confirmer la suppression » apparaît. Après confirmation il disparaît, y compris après rechargement (2 trades restants sur 3). |
| CA-7 | OK | Bob (1 trade) ne voit pas le trade d'Alice dans sa liste. Son bilan indique 1 trade et +1,00. L'adresse de modification du trade d'Alice affiche « Page introuvable », sans fuite de texte. |
| CA-8 | OK | Voir l'angle 1 : modification et suppression forgées avec l'identifiant d'Alice, trade d'Alice inchangé (ALICE/X, +50,00, raison conservée). |
| CA-9 | OK | `/app/bilan` sans trade : « Notez au moins un trade pour voir votre bilan. » avec lien « Noter un trade ». |
| CA-10 | OK | Trades +20, −10 et +30 : 3 trades, `+40,00`, `67 %`, `+25,00`, `−10,00`. |
| CA-11 | OK | Ligne « Pas de plan » : 2 trades et `−15,00`. Ligne « Sans erreur notée » : 1 trade et `+20,00`. |
| CA-12 | OK | 20 trades créés, 21ᵉ refusé avec « Le plan gratuit est limité à 20 trades. Passer au plan Pro » (lien vers `/app/abonnement`) : 20 lignes, y compris après rechargement. Suppression d'un trade puis ajout : accepté, 20 lignes. |
| CA-13 | OK | Lien du message, puis paiement simulé : plan « Pro ». 21ᵉ et 22ᵉ trades acceptés. Résiliation simulée : plan « Gratuit », 22 trades toujours visibles, nouvel ajout refusé avec le message de limite. |
| CA-14 | OK | Sans session, `/app`, `/app/bilan`, `/app/trades/<uuid>` et `/app/abonnement` redirigent vers `/connexion`. |

Aucune erreur console du navigateur sur l'ensemble des parcours. Le double clic sur « Ajouter » n'a créé qu'un seul trade.

## Défauts
1. [mineur] Le bilan n'est pas cohérent avec la liste quand des résultats s'arrondissent à zéro. Étapes : noter 3 trades à +0,004, +0,004 et +0,004 (achat 100 → 100,004, quantité 1). Attendu : le résultat total affiché est la somme des montants affichés (0,00). Observé : la liste montre trois « 0,00 » et le bilan « Résultat total +0,01 ». Cas mesuré (11 trades) : somme des montants affichés `+1 753 086 420 000,00`, total du bilan `+1 753 086 420 000,01`. La ligne « Sans erreur notée » du tableau a le même écart (…440 000,01). La spec dit « additionnés tels quels », donc ce n'est pas forcément un écart à la spec. À trancher par le propriétaire du produit. Le gain moyen et la perte moyenne sont calculés sur les valeurs non arrondies, avec le même effet possible. Tous les chiffres du bilan sont par ailleurs exacts : je les ai recalculés en BigInt et ils concordent.
2. [mineur] Mise en page à 375 px : les mots et les nombres sont coupés au milieu. Étapes : avec les trades de l'angle 3, ouvrir `/app` puis `/app/bilan`. Observé en liste : « · V / ente » et « · A / chat » (le sens est coupé après une paire de 20 caractères ou de 19 caractères avec « / »). Observé au bilan : les cartes coupent les nombres en tranches illisibles (« +1 753 086 4 / 20 000,01 », « +250 000 00 / 0 000 188 27 / 1 602 500,00 »). Dans le tableau, le « 1 » final de « +753 086 440 000,0 / 1 » est isolé sur sa ligne. Le sens du trade en liste et ces nombres sont lisibles mais peu soignés. Cause probable : `break-all` sur la ligne de la paire et sur `Result`. Pas de débordement horizontal.
3. [mineur] La règle « paire de 1 à 20 caractères » est contournée par la mise en majuscules. Étapes : saisir 20 fois « ß » dans Paire et valider. Attendu : refus ou stockage de 20 caractères. Observé : trade accepté, stocké `SSSS…` sur 40 caractères (vérifié en base : longueur 40). La limite est vérifiée avant `toUpperCase()`.
4. [mineur] Accord grammatical : « La quantité doit être supérieur à zéro. » (« supérieure »).
5. [mineur] Pour un trade d'un autre compte ou un identifiant mal formé, la page « introuvable » est renvoyée avec le statut HTTP 200 (contenu correct). Probablement lié au rendu en flux. Aucune fuite de données.
6. [majeur pour la barrière] Le test e2e « des montants énormes… 375 px » échoue de façon reproductible (voir Gate). Il faut dire si c'est le test ou l'app qui est en cause. Dans mes parcours, le tableau du bilan s'affiche normalement, sans débordement.

## Preuves des trois angles

**1. Isolation entre comptes (IDOR).** Aucune faille trouvée.
- Dans le navigateur de Bob, j'ai intercepté la modification et la suppression de son propre trade et remplacé l'identifiant par celui d'Alice, avec un autre nom de paire et un autre prix. Le serveur répond « Ce trade est introuvable. » pour la modification, et rien pour la suppression. Le trade d'Alice reste inchangé (liste et formulaire de modification relus).
- Rejeu direct des actions serveur (en-tête `next-action` capturé, formulaire multipart reconstruit) avec les cookies de Bob et l'identifiant d'Alice, avec le chemin d'Alice puis celui de Bob : « introuvable », liste d'Alice identique avant et après.
- Même rejeu sans aucun cookie : réponse de redirection vers la connexion, rien modifié.
- Un identifiant d'action inconnu donne 400.
- Routes `/api/trades`, `/api/trades/<id>` : 404 en GET, DELETE, PUT, PATCH et POST. Il n'existe pas d'API de trades.
- Un GET RSC de Bob sur la page de modification d'Alice ne contient aucune donnée d'Alice.

**2. Concurrence sur le quota gratuit (vrai Postgres 16, comptage relu en SQL).** Aucune faille trouvée.
- Un trade déjà créé, puis 40 requêtes parallèles : 19 acceptées, 21 refusées, 20 lignes en base.
- 19 trades, puis 6 onglets du même compte cliquant « Ajouter » simultanément : 20 lignes en base. Cinq onglets affichent le message de limite.
- 19 trades, puis 30 requêtes parallèles : 20 lignes en base.

**3. Valeurs limites de calcul.** Les montants affichés sont justes dans tous les cas. J'ai comparé chaque résultat de liste à un recalcul en BigInt exact.
- Entrée et quantité à 999999999999,99999999 : −999 999 999 998 999 999 980 000,00 (achat, sortie 1) et +999 999 999 999 999 999 970 000,00 (vente, sortie 0,00000001).
- 8 décimales × quantité énorme : +753 086 430 000,00.
- Prix qui ne diffèrent que d'un 8ᵉ décimal : 0,00. Le trade à 0,00000001 × 0,00000001 donne aussi 0,00.
- Arrondis : +0,004 donne 0,00 (neutre), +0,005 donne +0,01, −0,005 donne −0,01.
- Gros écart de 10⁻⁸ sur 10¹² unités : −10 000,00.
- Bilan sur 11 trades : total, gain moyen, perte moyenne, taux 36 %, lignes par erreur, tous égaux à mon recalcul.
- Un trade enregistré à nouveau sans changement garde le même résultat. Le préremplissage est correct (`999999999999,99999999`).
- Sauf le point 1 des défauts, le bilan est cohérent avec la liste.
- Mise en page à 375 px : liste, bilan et page de modification sans débordement horizontal (`scrollWidth` = 375, aucun élément au-delà du bord droit). J'ai regardé les captures. Boutons Modifier et Supprimer cliquables, rien ne se chevauche. Défaut 2 : coupures de mots et de nombres, et une colonne « Résultat cumulé » étroite qui passe sur 2 ou 3 lignes.
- Validations : refusés comme attendu : 13 chiffres, 9 décimales, négatif, texte, « 1,5,5 », quantité 0, paire d'espaces, date antérieure à 2009, date à plus de 1 jour en avance, raison de 501 caractères, paire de 21 caractères. Acceptés : raison de 500 caractères, date de demain en temps universel (permis par la spec), `<b>x</b>&"'` affiché comme du texte.

## Non couvert
- Les parcours ont été rejoués sur Postgres 16 uniquement. La base embarquée (PGlite) n'a été exercée que par la barrière, via ses tests e2e, pas par mes scripts.
- Pas de Stripe réel : le paiement et la résiliation sont simulés (`/dev/paiement`).
- Pas de test sur un vrai appareil mobile ni sur d'autres navigateurs que Chromium.
- Je n'ai pas élucidé la cause de l'échec du test e2e 375 px (test ou application).
- Je n'ai pas lu le code des tests e2e au-delà du test en échec, ni cherché `TODO`, `console.log` ou données factices dans le code (étape 5 de qa.md non faite). La barrière a vérifié les secrets : OK.
- Pas de test de charge au-delà de 40 requêtes parallèles, ni de concurrence suppression/ajout.

Nettoyage : serveur Next et Postgres temporaire arrêtés, dossier de scripts supprimé, `git status --short` vide (aucun fichier modifié par moi).

---

<!-- Tour 1 -->
# QA journal-crypto — 2026-12-08
Verdict : À CORRIGER

Le gate est vert, l'isolation entre comptes tient et le quota gratuit résiste à la concurrence sur un vrai Postgres. L'affichage casse en revanche avec des montants énormes, y compris à 375 px, et ces valeurs sont acceptées par la validation. D'où les deux défauts majeurs.

Deux ensembles de CA ne sont pas prouvés par un rejeu complet de ma part :
- CA-1, CA-2, CA-3, CA-5, CA-6, CA-7, CA-9, CA-10, CA-11 : je n'ai vu que le gate (voir Non couvert).
- CA-4 : un défaut y est observé (voir plus bas).

| Critère | Résultat | Preuve |
|---|---|---|
| Gate | OK | `npm run gate` : toutes les étapes OK, `GATE: VERT`. |
| Tests e2e non tricheurs | OK | J'ai lu `e2e/trades.spec.ts` et `abonnement.spec.ts`. Les assertions portent sur les résultats visibles (`+20,00`, `−20,00`, lignes du bilan, compte de trades). CA-8 forge bien l'identifiant. |
| CA-1, 2, 3, 5, 6, 7, 9, 10, 11 | NON VÉRIFIÉ (rejeu) | Passés dans les e2e du gate, non rejoués par mon script. |
| CA-2 / CA-3 (partiel) | OK | Mon script a affiché `+0,50` pour un achat à 0,5 et `−0,01` pour une vente arrondie, et le calcul exact est confirmé (cf. calculs). |
| CA-4 | ÉCHEC (partiel) | Paire vide, champs vides et prix invalide donnent le bon message sans ajout. En revanche, une date de demain (UTC) est acceptée (défaut 3). |
| CA-8 | OK | Voir « Isolation » ci-dessous. |
| CA-12 | OK | Sur Postgres : 20 trades, le 21ᵉ est refusé avec « Le plan gratuit est limité à 20 trades. » et le lien « Passer au plan Pro », compteur resté à 20. Après suppression d'un trade, l'ajout est accepté (20). |
| CA-13 | OK | Paiement simulé puis ajout du 21ᵉ accepté (21). Après résiliation : 21 trades visibles, nouvel ajout refusé. |
| CA-14 | OK | Sans session, `/app` et `/app/bilan` redirigent vers `/connexion`. |
| Console navigateur | OK | Aucune erreur sur les parcours rejoués. |
| Double clic sur « Ajouter » | OK | `dblclick` : 1 seul trade en base. |
| Secrets, TODO, console.log | OK | grep sur `src` et `e2e` : rien trouvé. |

## Défauts
1. [majeur] Bilan : débordement horizontal à 375 px avec de gros montants.
   - Étapes :
     - Créer un compte et ajouter 10 trades, dont : achat paire `WWWWWWWWWWWWWWWWWWWW` entrée 999999999999.99999999, sortie 1, quantité 999999999999.99999999 ; vente paire `MMMMMMMMMMMMMMMMMMMM` entrée 999999999999.99999999, sortie 0.00000001, quantité 999999999999.99999999.
     - Ouvrir `/app/bilan` en 375 px.
   - Attendu : rien ne déborde (consigne qa.md).
   - Observé :
     - `scrollWidth` = 584 pour `clientWidth` = 375.
     - Les valeurs « Résultat total », « Gain moyen » (`+166 666 666 666 666 666 663 333,42`) et « Perte moyenne » dépassent de leur carte.
     - Dans le tableau, « 10 » et le résultat sont collés (`10+1 000 000 000 000,50`).
     - À 1280 px, pas de débordement.
2. [majeur] Liste `/app` : en 375 px, le trade au gros résultat écrase la colonne paire/sens/date.
   - Étapes : avec les mêmes trades, ouvrir `/app` en 375 px.
   - Attendu : texte lisible.
   - Observé :
     - Pour les trades `MMMM…` et `WWWW…`, la colonne gauche tombe à une lettre par ligne (« M / M / M… V / en / te / . / 0 / 8 / … »).
     - Chaque ligne fait des centaines de pixels de haut.
     - Le contrôle de débordement horizontal ne le détecte pas (aucun `scrollWidth` en trop).
   - Cause probable : le résultat n'a pas de retour à la ligne ni de plafond de largeur.
   - Remarque : la validation accepte jusqu'à 12 chiffres avant la virgule, donc ces valeurs sont saisissables. Un achat à 99 999 999 999 × 99 999 999 999 donnerait le même effet.
3. [mineur] Une date « demain » est acceptée, alors que la spec dit « pas dans le futur ».
   - Étapes : sur `/app`, saisir une date égale à demain en UTC (2026-12-09, avec « aujourd'hui » = 2026-12-08), avec une paire et des prix valides, puis « Ajouter ».
   - Attendu : le message « La date ne peut pas être dans le futur. »
   - Observé : le trade est créé (compte passé de 1 à 2).
   - Cause : `latestDay()` ajoute 24 h volontairement pour tolérer les fuseaux. Cet écart avec le CA-4 est probablement voulu, mais il n'est pas documenté dans la spec.
4. [mineur] Un résultat positif ou négatif qui s'arrondit à zéro s'affiche sans signe, comme un trade neutre, mais compte comme gagnant ou perdant.
   - Étapes : noter un achat entrée 1, sortie 1.004, quantité 1 (+0,004). Noter aussi entrée 0.00000001, sortie 0.00000002, quantité 0.00000001.
   - Observé : les deux s'affichent `0,00`, en gris neutre. Dans mon jeu de test, le taux de réussite (60 %) compte ces trades comme gagnants.
   - Attendu : à défaut d'afficher le signe, une indication cohérente. Aujourd'hui `0,00` neutre côtoie un « gagnant » dans le bilan.
   - Le même cas existe pour un résultat à −0,004, affiché `0,00`.

## Preuves des angles demandés
- **Isolation (IDOR) : OK.**
  - J'ai capturé les vraies requêtes d'action serveur de Bob (modification et suppression) et les ai rejouées avec l'identifiant du trade d'Alice. La modification renvoie « Ce trade est introuvable. » et la suppression ne fait rien.
  - Rejeu anonyme (sans cookie) : l'action est traitée comme non connectée et ne touche rien.
  - Bob ouvre l'adresse de modification d'Alice : « Page introuvable ».
  - À la fin, le trade d'Alice est intact (`+20,00`, bilan `+20,00`).
  - `/api/billing/webhook` répond 405 en GET et 400 en POST non signé.
- **Concurrence sur un vrai Postgres 16 : OK.**
  - 19 trades déjà en base et 8 onglets du même compte cliquant « Ajouter » simultanément : exactement 20 en base.
  - Compte à 0 puis 40 requêtes d'action serveur rejouées en parallèle : exactement 20 en base.
  - Je n'ai pas rejoué ce test sur la base embarquée (voir Non couvert).
- **Calculs : corrects, sauf l'affichage ci-dessus.**
  - J'ai comparé l'affichage à un calcul BigInt exact. Les valeurs extrêmes sont justes :
    - `−999 999 999 998 999 999 980 000,00`
    - `+999 999 999 999 999 999 970 000,00`
    - `+10 000,00` pour 0.12345678 → 0.12345679 × 999999999999
    - arrondi de 0,005 en `+0,01` et de −0,005 en `−0,01`
    - virgule et espaces dans la saisie (`1 234,5`, `0,5`) bien lus
  - Le total (`+1 000 000 000 000,50`), la moyenne des gains et la moyenne des pertes correspondent au calcul attendu.
  - 13 chiffres avant la virgule : refusé avec « doit être un nombre (8 décimales au plus) ».
  - La page de modification en 375 px ne déborde pas.
  - Captures : `/tmp/qa-app-375.png`, `/tmp/qa-bilan-375.png`.

## Non couvert
- Je n'ai pas rejoué par script les parcours CA-1, 2, 3, 5, 6, 7, 9, 10 et 11 isolément. Ils ne sont couverts que par le gate (e2e verts) et par les vérifications partielles ci-dessus.
- Le test de concurrence n'a pas été refait sur la base embarquée PGlite, car l'accent était demandé sur Postgres.
- Aucun test avec un vrai Stripe ni avec un fuseau horaire client différent d'UTC.
- Une saisie de 501 caractères dans « Raison » et le rendu à 375 px de tous les écrans d'authentification n'ont pas été testés séparément.
- L'état final du dépôt est propre : `git status --short` est vide. Les processus `next-server` et Postgres sont arrêtés, et le dossier temporaire de Postgres est supprimé.

---

# QA journal-crypto (passe ciblée P1 à P6) — 2026-12-08
Verdict : LIVRABLE sous réserve des deux points de « Défauts » (aucun bloquant ni majeur). Précision : « LIVRABLE » au sens de cette passe ciblée. Les pages légales sont encore en brouillon, voir le défaut 3. Les CA-n de la spec n'ont pas été rejoués un par un. Sont NON VÉRIFIÉS : la résiliation (portail simulé), la lecture du code des tests e2e et la recherche de secrets ou TODO dans le code.

| Critère | Résultat | Preuve |
|---|---|---|
| P1 Gate | OK | `npm run gate` : les 10 étapes OK (tests neutralisés, critères couverts, secrets, dépendances, types, lint, migrations, tests et couverture, build, e2e), « GATE: VERT ». |
| P2.a Promesses de l'accueil = fonctions vues | OK | Gain et perte calculés à l'achat et à la vente (+20,00 pour un achat, −20,00 pour une vente à découvert). Erreur notée puis bilan par erreur (« Pas de plan 1 trade −20,00 »). Bilan à quatre chiffres : trades, résultat total, taux de réussite, gain moyen, perte moyenne. Limite gratuite de 20 et trades privés (le compte B obtient « Page introuvable » sur le trade de A). « Trades illimités » avec le plan Pro : 21 trades acceptés après paiement simulé. « Sans carte bancaire » : le plan gratuit n'a demandé aucune carte. Les cinq « ce que Journal Crypto ne fait pas » sont cohérents avec l'interface. |
| P2.b Prix cohérent accueil, /cgu, /app/abonnement | OK avec réserve (défaut 1) | Accueil : « 5 € par mois » et « Gratuit jusqu'à 20 trades ». /cgu : « 5 € par mois » et offre gratuite limitée. /app/abonnement : « Jusqu'à 20 trades. Le plan Pro lève cette limite. » Aucun prix contradictoire, mais cette page n'en affiche aucun. |
| P2.c Aucun témoignage, chiffre client ou garantie | OK | Lecture du texte rendu de `/` : rien de tel. Les seuls chiffres sont 0 €, 5 €, 20 trades et « trente secondes ». La FAQ nie même toute promesse de gain. |
| P2.d Lisible à 375 px | OK | `/` sans débordement horizontal (scrollWidth = clientWidth = 375), capture pleine page examinée : texte lisible, boutons visibles. |
| P3.a Pied de page sur toutes les pages | OK | Les trois liens (mentions légales, CGU, confidentialité) sont visibles sur 14 pages testées : `/`, `/connexion`, `/inscription`, `/mot-de-passe-oublie`, `/reinitialisation`, `/mentions-legales`, `/cgu`, `/confidentialite`, `/app`, `/app/bilan`, `/app/abonnement`, `/app/compte`, une page 404, `/dev/paiement`. |
| P3.b Lisibles à 375 px | OK | Aucun débordement sur les trois pages, ni sur les autres pages listées ci-dessus. |
| P3.c Cookies | OK | Après inscription et connexion, un seul cookie : `better-auth.session_token`. Aucun cookie pour un visiteur anonyme sur `/`, `/inscription`, `/connexion`. Cela correspond à « un seul cookie, nécessaire à la connexion ». |
| P3.d Données collectées | OK | Nom, e-mail, mot de passe haché, trades, sessions avec IP et navigateur, abonnement, preuve d'acceptation : tout cela est visible dans l'export, qui correspond à la liste de /confidentialite. Les compteurs de tentatives, ajoutés au code de la page, n'ont pas été vérifiés. |
| P3.e Ce que la suppression efface | OK sauf non vérifiés | Après suppression, la réinscription avec la même adresse donne 0 trade, 0 abonnement, un plan Gratuit et une nouvelle preuve d'acceptation. Non vérifiés : la résiliation de l'abonnement chez Stripe (paiement simulé seulement) et la purge des jetons en attente et des compteurs de tentatives. |
| P3.f Mentions et textes en brouillon | Constat | Les trois pages affichent encore `[À COMPLÉTER]` (éditeur, adresse, SIRET, TVA, hébergeur, médiateur, rétractation, responsabilité, droit applicable, transferts, conservation) et un bandeau « Brouillon ». C'est voulu (le démarrage est refusé en production tant que c'est incomplet), mais les pages ne sont pas publiables en l'état (défaut 3). |
| P4.a Inscription impossible sans acceptation (UI) | OK | La case décochée donne « Vous devez accepter les conditions générales. » |
| P4.b Inscription impossible sans acceptation (serveur direct) | OK | POST `/api/auth/sign-up/email` sans `acceptedTerms`, avec `false`, ou avec une mauvaise version : 400 `TERMS_NOT_ACCEPTED`, aucun e-mail envoyé dans l'outbox. |
| P4.c Preuve affichée dans /app/compte | OK | « Conditions générales : version 2026-12, acceptées le 8 décembre 2026 », et même version et date horodatée dans l'export. |
| P4.d Preuve non modifiable | OK | À l'inscription, `termsVersion` et `termsAcceptedAt` forgés : 400 `FIELD_NOT_ALLOWED`. Connecté, `update-user` avec ces champs : 400. `set-user` et `admin/update-user` : 404. `change-email` : désactivé. Après toutes ces tentatives, la page compte et l'export affichent toujours 2026-12 et la date d'origine. |
| P5.a Export complet | OK | L'export contient les trades créés pendant mes parcours (créés, modifiés, ajoutés après suppression), l'abonnement simulé et les sessions (IP, navigateur, sans jeton). Il ne contient aucun trade ni aucune adresse du compte B, et aucun mot de passe haché ni jeton de session. Réponse 200 en téléchargement JSON (`mes-donnees.json`). |
| P5.b Suppression exige le bon mot de passe | OK | Mauvais mot de passe : « Mot de passe incorrect. », la session reste valide. Champ vide, case non cochée : messages d'erreur. API directe sans mot de passe ou avec un mot de passe vide : 400 `PASSWORD_REQUIRED`. API avec un mauvais mot de passe : 400 `INVALID_PASSWORD`. |
| P5.c Après suppression (compte gratuit) | OK | Connexion refusée (« E-mail ou mot de passe incorrect. »). L'ancien cookie de session redirige vers `/connexion`, l'export répond 401 et `get-session` renvoie null. Les données du compte B sont intactes. La réinscription avec la même adresse donne un espace vide : 0 trade, 0 abonnement. |
| P5.d Compte abonné | OK | Passage au plan Pro (paiement simulé sur /dev/paiement), puis suppression avec le bon mot de passe : redirection vers `/`, connexion impossible, ancienne session morte, réinscription avec la même adresse donne plan « Gratuit » et 0 trade. |
| P6.a Ajouter, modifier, supprimer | OK | Ajout d'un achat 100→110×2 : +20,00. Vente 100→110×2 : −20,00. Prix de sortie changé à 120 : le résultat devient +40,00. Suppression avec confirmation : le trade disparaît. |
| P6.b Bilan | OK | Avec +40 et −20 : 2 trades, total +20,00, 50 %, gain moyen +40,00, perte moyenne −20,00. Ligne « Pas de plan : 1, −20,00 » et « Sans erreur notée : 1, +40,00 ». |
| P6.c Limite gratuite | OK | Au 21ᵉ trade : « Le plan gratuit est limité à 20 trades. Passer au plan Pro » (lien vers `/app/abonnement`), la liste reste à 20. Après suppression d'un trade, l'ajout passe (20). Après paiement simulé, le 21ᵉ est accepté. |
| P6.d Résiliation et trades visibles ensuite | NON VÉRIFIÉ | Je n'ai pas cliqué sur « Résilier (simulation) ». Cela concerne aussi la promesse « Résiliable à tout moment ; vos trades restent visibles » de l'accueil. |

## Défauts
1. [mineur] `/app/abonnement` n'affiche pas le prix. Ouvrir la page : on lit « Plan actuel : Gratuit », « Jusqu'à 20 trades. Le plan Pro lève cette limite. » et le bouton « Passer au plan Pro », sans « 5 € par mois ». La page /dev/paiement (simulée) n'en affiche pas non plus. Attendu : le prix à l'endroit où l'on s'engage, cohérent avec l'accueil et la CGU. Aucune incohérence, seulement une omission.
2. [mineur] Le nom n'est pas validé côté serveur quand l'utilisateur est connecté. POST `/api/auth/update-user` avec `{name:''}` renvoie 200, avec 5000 caractères renvoie 200. La validation (1 à MAX_NAME) n'existe qu'à l'inscription (le hook ne couvre que `/sign-up/email`). Attendu : 400 comme à l'inscription. Observé : un nom vide ou de 5000 caractères est enregistré (la page `/app/compte` l'affiche ensuite, sans casser la mise en page). Cela ne touche pas la preuve d'acceptation.
3. [mineur, hors code] Les pages légales contiennent encore `[À COMPLÉTER]` et le bandeau brouillon : ces textes doivent être complétés et relus par un juriste avant toute mise en production. L'app refuse d'ailleurs de démarrer en production en l'état, ce qui est le comportement attendu.

## Non couvert
- Résiliation via le portail simulé et conservation des trades après résiliation (P6.d).
- Résiliation réelle chez Stripe, et effacement chez Stripe, Resend ou dans les sauvegardes (non testables en mode simulé).
- Purge des jetons de vérification en attente et des compteurs de tentatives après suppression (le code l'annonce, je ne l'ai pas observé).
- Les e2e existants n'ont pas été relus pour juger s'ils trichent (étape 3 de la méthode), car la passe était ciblée.
- La recherche de secrets, TODO ou `console.log` dans le code n'a pas été faite : le gate signale « aucun secret ».
- Seule erreur console observée : le 404 volontaire sur la page inexistante, aucune autre sur les parcours joués.
- Le serveur de test (port 3200) a été arrêté ; aucun fichier de `apps/` ou `template/` modifié.

---

# QA journal-crypto (passe apparence, thème sombre) — 2026-12-08
Verdict apparence : À CORRIGER (2 défauts majeurs, 1 majeur selon WCAG 1.4.11, plusieurs mineurs). Le gate est vert et les fonctions n'ont pas régressé sur les parcours rejoués.

| Critère | Résultat | Preuve |
|---|---|---|
| V1 gate | OK | `npm run gate` : 10 étapes OK, « GATE: VERT » |
| V2 captures à l'œil, 1280 et 375 | OK, sauf défauts 1 à 6 | Tous les écrans de la liste ont été capturés pleine page aux deux largeurs. J'ai relu à l'œil l'accueil, les écrans d'auth (vide, erreurs, boîte, connexion, oubli, réinitialisation), les pages légales, la 404, `/app` (vide, erreurs, rempli, limite), le bilan (vide, rempli), la modification, la suppression, l'abonnement (gratuit, Pro), `/dev/paiement` et le compte (erreurs). Paire de 20 « W » et montants à 20 chiffres : pas de coupure, retour à la ligne aux milliers. |
| V3 contraste | ÉCHEC (défaut 2) | Mesure de la couleur calculée du texte contre le fond composé (alpha et opacité inclus), sur tous les textes visibles de chaque capture. Voir détail ci-dessous. |
| V4 clavier | ÉCHEC (défaut 1) | Parcours Tab sur `/inscription` (9 arrêts), `/app` (16) et `/app/compte` (9), une capture par arrêt. |
| V5 remplissage auto et sélection | PARTIEL | Sélection lisible. Remplissage automatique non vérifié (voir « Non couvert »). |
| V6 scène animée | OK | Voir détail ci-dessous. |
| V7 gains/pertes | OK | Signes écrits : `+20,00`, `−20,00`, `0,00` pour le neutre, dans la liste, le bilan et le tableau par erreur. |
| V8 cohérence | OK | Aucun fond blanc ni texte sombre sur sombre. Aucun élément à l'ancien style clair. |
| V9 console et débordement | OK | Aucun débordement horizontal sur aucun écran, ni à 1280 ni à 375 (scrollWidth = clientWidth). Console : seules apparaissent les erreurs réseau attendues (401 mauvais mot de passe, 404 de la page inexistante, 400 de la suppression de compte avec un mauvais mot de passe). Aucune exception JS. |

## Détail des mesures
Contrastes OK (texte normal, minimum 4,5:1) :
- Texte courant : 17,1:1 sur la page, 15,9:1 sur les cartes.
- Texte secondaire `text-dim` : 8,3:1 sur la page, 7,7:1 sur les cartes.
- Liens : 9,9 à 10,6:1.
- Libellés de champs (texte secondaire) : 8,3:1 sur la page, 7,7:1 sur les cartes.
- Textes d'aide : 8,3:1 sur la page, 7,7:1 sur les cartes.
- Erreurs : 8,5 à 9,1:1.
- Avertissement (bandeau brouillon des pages légales, `/dev/paiement`) : 10,9:1.
- Succès/gain : 11,7 à 12,5:1.
- Saisie dans les champs : 17:1.
- Texte du bouton principal : 10,6:1 sur la partie claire du dégradé, 4,97:1 sur la partie la plus foncée (#7c6cf6). Le script a rendu 1:1 pour ces boutons, c'est un artefact de mesure ; j'ai recalculé à la main.
- Bouton secondaire : 14,8 à 16:1.
- Focus de champ : bordure neon/60 à 3,24:1.
- Anneau de focus pulse (liens, champs, cases, boutons secondaires) : 10,6:1.

## Défauts
1. [majeur] Anneau de focus invisible sur les boutons principaux (V4). Écrans : `/inscription` (« Créer mon compte »), `/app` (« Ajouter »), `/connexion`, formulaires de modification, de réinitialisation et `/dev/paiement`, aux deux largeurs. Observé : à la touche Tab, la couleur calculée de l'anneau de ces boutons est `rgb(12,11,20)` (la couleur du fond de page). Ailleurs, l'anneau est `#c4b5fd` (liens, champs, cases, boutons secondaires). Résultat : un trait sombre sur fond sombre, à peine un liseré dans la lueur du bouton. Le bouton actif n'est pas repérable au clavier (WCAG 2.4.7).
2. [majeur] Bordures des champs quasi invisibles (V3, WCAG 1.4.11). `border-line` (#2a2740) contre le fond mesure 1,36:1 sur la page (`/inscription`, `/connexion`, `/mot-de-passe-oublie`) et 1,27 à 1,32:1 dans la carte du formulaire de trade, soit un seuil de 3:1 à moins de la moitié. La forme du champ ne se lit que par son fond légèrement plus sombre. Même chose pour les selects, la zone de texte et le champ date.
3. [mineur] Placeholder « BTC/USDT » à 3,61:1 (seuil 4,5:1) : `placeholder:text-dim/60`. Écrans `/app` et la page de modification.
4. [mineur] Libellés de la scène de l'accueil petits à 375 px : le SVG est réduit à 277 px de large, soit des textes de 9 px (13,6 px à 1280 px). Lisibles mais petits.
5. [mineur] Formulaire de trade avec erreurs de validation, à 1280 px : le select « Sens » s'étire (environ 56 px contre 45 px pour les champs voisins) quand le champ voisin affiche un message d'erreur, et sa position se décale par rapport à « Paire ».
6. [mineur] Le pied de page (liens légaux) n'est pas aligné avec la colonne de contenu : à 1280 px, il commence à x=328 alors que le formulaire de `/inscription` commence à x=472, et que le texte de l'accueil commence à x=152 pour des liens centrés.
7. [mineur, information] États désactivés (pendant l'envoi ou avant l'hydratation) : le bouton principal à 50 % d'opacité tombe à 2,1:1 sur sa partie violette (3,4:1 sur la partie claire). Les composants désactivés sont exemptés de WCAG, donc ce n'est pas bloquant. Le bouton « Supprimer mon compte » en rose désactivé est à 3:1.
8. [mineur, hors thème] Les pages `/cgu` et `/mentions-legales` affichent encore « [À COMPLÉTER] » et un bandeau « Brouillon ». Ce n'est pas un défaut d'apparence, mais c'est visible par le client.

## V4/V5/V6 en détail
- Cases à cocher : fond grisé, visible dans le thème (`color-scheme: dark`). La case cochée du formulaire de suppression est bleu clair. Anneau de focus visible.
- Listes déroulantes : texte `rgb(241,238,252)` et `color-scheme: dark` sur les options. La liste native ouverte n'apparaît pas sur les captures Playwright (voir « Non couvert »).
- Champ date : icône du calendrier visible ; le focus de chaque segment est repérable.
- Sélection de texte : texte clair sur fond violet semi-transparent, lisible dans un champ et dans du texte courant.
- Scène : aux deux largeurs, 3 libellés (« Trade », « Erreur notée », « Bilan »), sans chevauchement ni coupure (mesure des cadres : écarts de 10 à 60 px). Elle a `role="img"` et `aria-label="Un trade noté, l'erreur associée, puis le bilan."`, plus une légende en `sr-only`. Sans `prefers-reduced-motion` : 11 animations en cours. Avec `emulateMedia({reducedMotion:'reduce'})` : 0 animation, 0 nom d'animation actif, aux deux largeurs.

## Non couvert
- Remplissage automatique du navigateur : Chromium headless ne le déclenche pas, et le CSS ne contient aucune règle `:-webkit-autofill`. Le rendu par défaut de Chrome en `color-scheme: dark` est probablement lisible, mais je ne l'ai pas vu.
- Liste déroulante native ouverte : le menu natif n'est pas rendu dans les captures. J'ai seulement mesuré les couleurs calculées.
- Fond du texte sur les halos : le fond de page est supposé uni (#0c0b14) dans le calcul. Les halos violets sont à moins de 22 % d'opacité et ne changent pas les verdicts, mais je ne les ai pas échantillonnés pixel par pixel.
- Effets de survol (`hover`) : non mesurés.
- Dans les captures pleine page à 375 px, une bande de fond plus claire apparaît à environ 240–275 px de haut. C'est vraisemblablement un artefact de `background-attachment: fixed` en capture pleine page ; je n'ai pas pu le confirmer à l'écran réel.

---

# QA journal-crypto (passe apparence, thème sombre, tour 2) — 2026-12-08
Verdict : À CORRIGER (apparence). Les défauts 1 à 6 sont corrigés, sauf un point mineur. Mais la correction « fond de page non fixe » crée une coupure de fond visible toutes les 800 px, défaut majeur.

| Critère | Résultat | Preuve |
|---|---|---|
| R1 gate | OK | `npm run gate` : 10 étapes OK, « GATE: VERT ». |
| R2 défaut 1, focus | OK | Voir détail ci-dessous. |
| R3 défaut 2, contours des champs | OK pour les contours ; ÉCHEC partiel pour l'état d'erreur | Voir détail ci-dessous. |
| R4 défaut 3, texte d'exemple | OK | Voir détail ci-dessous. |
| R5 défaut 4, scène | OK | Taille et chevauchements mesurés aux deux largeurs. |
| R6 défaut 5, hauteurs en erreur | OK (écart natif de 2 px) | Mesuré aux deux largeurs. |
| R7 défaut 6, pied de page | OK | Centrage mesuré à 1280 et 375 sur 4 pages. |
| R8 régressions | ÉCHEC (défaut A) | Pas de débordement, pas d'erreur console, mais une coupure de fond visible. |

## Détail
**R2 (focus).** J'ai atteint chaque élément par Tab, avec 600 ms d'attente avant de mesurer, aux deux largeurs.
- Boutons principaux : le contour est `solid 2px rgb(241,238,252)` (#f1eefc), à 4 px de décalage. Contraste de 15,9 à 17,1:1 contre ce qui l'entoure (fond de page ou carte). Boutons concernés : « Créer mon compte » (atteignable même formulaire vide) ; « Me connecter », « Recevoir le lien », « Enregistrer » (réinitialisation et modification) ; « Ajouter », « Payer (simulation) » ; « Commencer gratuitement » et « Créer mon journal » sur l'accueil.
- Boutons secondaires, liens, champs, cases, listes, date, zone de texte, « Supprimer mon compte », « Télécharger mes données », « Se déconnecter », « Modifier », « Supprimer », liens du pied de page : `solid 2px rgb(196,181,253)` (#c4b5fd) à 3 px, contraste de 9,9 à 10,6:1.
- Réserve mineure : le 4e arrêt Tab du champ date, le bouton calendrier interne, a `outline: none`. L'élément hôte n'a plus d'anneau à cet arrêt. Les segments jour, mois et année ont leur anneau.

**R3 (contours).**
- Contour des champs, listes, zone de texte et date : `--color-edge` #7772a0. Contraste 4,38:1 sur la page, 4,08:1 sur les cartes (calculé depuis les couleurs mesurées). Les 8 champs du formulaire de trade ont bien cette couleur.
- Focus d'un champ : bordure #c4b5fd (10,6:1) plus anneau de 2 px. Il se distingue nettement de l'état normal.
- Échec partiel (voir défaut B) : en erreur de validation, un champ `aria-invalid` a exactement le même contour que les champs normaux, rgb(119,114,160). Le style `aria-invalid` n'existe pas dans le CSS. L'erreur ne se lit que par le message rose sous le champ.

**R4 (texte d'exemple).** Le placeholder « BTC/USDT » est en `text-dim/85`. Contraste calculé à partir des couleurs mesurées : 6,22:1 sur la page, 6,11:1 dans une carte (seuil 4,5:1).

**R5 (scène).** À 375 px : SVG de 277 px de large, échelle 0,69. Les libellés sont de 17 unités SVG, soit 11,8 px réels (9 px avant). À 1280 px : 17,8 px. Boîtes des 3 libellés : aucun chevauchement, aucune coupure aux deux largeurs.

**R6 (formulaire de trade en erreur).** À 1280 px, les champs d'une même ligne ont le même `y` : 177/177, 285/285, 393/393. Le select « Sens » mesure 44 px contre 46 px pour « Paire ». Sans erreur, l'écart est identique : c'est la hauteur native du select, non plus un étirement (56 px avant). À 375 px, empilé, tout est cohérent.

**R7 (pied de page).** Sur `/`, `/inscription`, `/app` et `/cgu`, à 1280 px : les liens vont de x=450 à 830, centre 640. À 375 px : centre 187, liens sur 2 lignes centrées. Pas de débordement.

**R8 (autres régressions).** `scrollWidth` égal à `clientWidth` à 1280 et 375 sur `/`, `/app` (avec 3 trades), `/app/bilan`, `/app/compte`, `/app/abonnement`, `/cgu`, `/inscription`. Aucune erreur console ni exception JS. `/app` avec trades, bilan et compte relus aux deux largeurs : lisibles, signes +/− présents.

## Défauts
A. [majeur] Coupure de fond visible toutes les 800 px (régression due au retrait de `background-attachment: fixed`). Reproduire : ouvrir `/`, `/cgu` ou `/app` avec une page plus haute que la fenêtre (800 px de haut dans mon test), à 1280 ou 375 px. Faire défiler, ou capturer en pleine page. Attendu : fond continu. Observé : sur ces 3 pages, une ligne de coupure nette traverse la page à `y = 800`, hauteur de la fenêtre. Le dégradé se répète, avec un halo violet qui recommence et une bande plus claire. C'est visible à l'écran réel, en défilant. Cause mesurée : `html` mesure 800 px (la fenêtre) alors que `body` mesure 1132 à 4195 px. Le `background-image` du body est donc répété à chaque 800 px. Cela explique aussi la « bande plus claire à 240–275 px » notée au tour 1 en pleine page à 375 px. Ce n'était pas un artefact de `fixed`.

B. [mineur] L'état d'erreur d'un champ n'a pas de contour distinct. Un champ avec `aria-invalid="true"` a le même contour #7772a0 qu'un champ valide. L'erreur ne se lit que par le message rose, et `aria-invalid` est bien posé.

C. [mineur] Le bouton calendrier du champ date n'a pas d'anneau de focus (`outline: none`) au 4e arrêt Tab. Les segments jour, mois et année en ont un.

D. [mineur] Le select « Sens » mesure 44 px contre 46 px pour les champs voisins. C'est la hauteur native du select, sans effet visible sur l'alignement du haut. Informatif.

## Non couvert
- Je n'ai pas mesuré l'effet de survol.
- Je n'ai pas testé le remplissage automatique du navigateur.
- Je n'ai pas vu la liste native ouverte, qui n'apparaît pas dans Chromium headless.
- Je n'ai mesuré qu'une hauteur de fenêtre, 800 px.
- Je n'ai pas échantillonné pixel par pixel les halos. Les contrastes de texte du tour 1 ne sont pas revérifiés ; j'ai vérifié seulement le placeholder et les contours.

---

# QA journal-crypto (apparence, thème sombre, tour 3) — 2026-12-08
Verdict : LIVRABLE (apparence). Les défauts A, B (formulaire de trade) et C sont corrigés. Il reste un défaut mineur : sur l'inscription, aucun champ n'est marqué en erreur. Aucun défaut bloquant ou majeur.

| Critère | Résultat | Preuve |
|---|---|---|
| T1 gate | OK | `npm run gate` : 10 étapes OK, « GATE: VERT ». |
| T2 fond continu (défaut A) | OK | Détail ci-dessous. |
| T3 contour d'erreur (défaut B) | OK pour le trade, ÉCHEC mineur pour l'inscription | Détail ci-dessous. |
| T4 bouton calendrier (défaut C) | OK | Détail ci-dessous. |
| T5 non-régression du tour 1 | OK | Détail ci-dessous. |
| T6 débordement, console, lisibilité | OK | Détail ci-dessous. |

## Détail
**T2 (défaut A).**
- Pages et tailles : `/`, `/cgu`, `/app` (20 trades, 2983 px de haut à 1280 px et 3293 px à 375 px), `/app/bilan`, `/app/compte`, `/app/abonnement`, `/connexion`, `/inscription`. Chacune à 1280 et 375 px de large, avec 800 et 600 px de haut de fenêtre.
- Nouveau mécanisme : le décor est porté par `html` (`background-size: 100% 60rem`, `no-repeat`). `html` mesure encore la hauteur de la fenêtre, mais l'image ne se répète plus.
- Captures pleines pages : colonne x=5, plus x=20 et x=largeur−6, sur toute la hauteur. Le saut maximal entre deux pixels voisins est de 1 à 3 niveaux de couleur sur 255. Il n'y a aucune coupure à y=800 ni à y=600. La couleur descend en douceur de (27,24,50) à (12,11,20) dans les 300 à 450 premiers pixels. Ensuite elle est uniforme. Seule exception : 44 niveaux de saut à y≈3974 sur l'accueil à 375 px. C'est le trait de séparation du pied de page, que j'ai vu sur la capture, pas une coupure de fond.
- Captures de fenêtre après défilement (mi-page et bas, `/`, `/cgu`, `/app`, `/app/compte`, aux deux largeurs et aux deux hauteurs) : saut maximal de 1 à 2 niveaux. Relues à l'œil : six captures ; le fond est continu et le texte lisible partout.
- Pages courtes (`/connexion`, `/inscription`, `/mot-de-passe-oublie`) à 1280×800, 375×600 et 1280×600 : les pixels du bas valent (12,11,20), comme ceux de la page. Aucune bande d'une autre couleur sous le contenu.

**T3 (défaut B).**
- Formulaire de trade, envoyé vide : les champs en erreur (paire, prix d'entrée, prix de sortie, quantité) ont `aria-invalid=true` et un contour `rgb(255,143,168)`, contre `rgb(119,114,160)` à l'état normal. Contraste de ce contour sur la carte : 8,46:1 (seuil 3:1). Contre le contour normal, 2,07:1 en luminance, mais la teinte rose les distingue nettement. Les champs valides restent au contour normal.
- Un champ en erreur reste distinct du focus : le contour reste rose et s'y ajoute l'anneau `solid 2px #c4b5fd` à 3 px.
- Un champ corrigé retrouve son contour normal.
- Inscription : voir défaut 1.

**T4 (défaut C).** Tab dans le champ date : les arrêts jour, mois et année ont un anneau `#c4b5fd`. À l'arrêt du bouton calendrier, l'icône est entourée d'un carré clair bien visible. Défaut C corrigé.

**T5 (non-régression du tour 1).** Mesures faites par Tab, avec 600 ms d'attente, à 1280 et 375 px.
- Boutons principaux : anneau `solid 2px #f1eefc` à 4 px.
- Boutons secondaires et liens : anneau `solid 2px #c4b5fd` à 3 px.
- Contour des champs : `#7772a0`, soit 4,08:1 sur les cartes (seuil 3:1).
- Texte d'exemple : `text-dim` à 85 % d'opacité, soit 6,1 à 6,2:1 d'après la mesure du tour 2. Je n'ai pas recalculé le contraste cette fois, seulement relevé la couleur calculée.
- Scène de l'accueil : 3 libellés de 20 px de haut à 1280 px et 13 px à 375 px.
- Formulaire de trade en erreur, à 1280 px : champs d'une même ligne alignés. L'écart de hauteur du select (44 px contre 46 px) est inchangé et sans effet visible.
- Pied de page : centré à x=640 sur 1280 px et à x=187 sur 375 px.

**T6.**
- `scrollWidth` égal à `clientWidth` sur les 8 pages, aux deux largeurs et aux deux hauteurs.
- Aucune erreur console ni exception JS sur l'ensemble du parcours.
- Relues à l'œil : `/`, `/inscription` (en erreur), `/app` avec 20 trades, `/app/bilan` et `/app/compte`. Texte lisible, signes +/− présents. Aucun fond blanc ni zone sans fond. Je n'ai relu à l'œil que `/` à 1280 px et `/app/compte` à 375 px, pas chaque page aux deux largeurs.
- `/app/abonnement` : seuls le fond, l'absence de débordement et les anneaux de focus sont vérifiés. Je n'ai pas relu la page à l'œil.

## Défauts
1. [mineur] Sur l'inscription, aucun champ n'est signalé en erreur (B corrigé seulement pour le formulaire de trade). Reproduire : ouvrir `/inscription`, cliquer « Créer mon compte » avec le formulaire vide. Attendu : le champ concerné (Nom) a un contour distinct et `aria-invalid`. Observé : le message « Le nom est obligatoire. » s'affiche en bas du formulaire, mais Nom, e-mail et mot de passe gardent `rgb(119,114,160)` et `aria-invalid` est absent. L'erreur reste lisible par le texte rose, qui nomme le champ. Il manque seulement de poser l'attribut dans `AuthForm` (et probablement `ForgotPasswordForm`, `ResetPasswordForm`, `DeleteAccount`).
2. [mineur, hors thème, déjà connu] `/cgu` et `/mentions-legales` affichent encore « [À COMPLÉTER] » et le bandeau « Brouillon ».

## Non couvert
- Le champ date en erreur de validation.
- Les effets de survol, le remplissage automatique et la liste native ouverte, comme aux tours précédents.
- `/app/abonnement` n'a été mesuré que sur le fond, le débordement et le focus, pas relu à l'œil.
- Je n'ai pas recalculé les contrastes de texte du tour 1. Seuls ont été remesurés les contours, le focus et le texte d'exemple, d'après les couleurs calculées.

---

<!-- Révision après l'expert, tour 1 -->
# QA journal-crypto — 2026-12-08
Verdict : LIVRABLE

Tour 1 de la révision du 8 décembre 2026. `npm run gate` : VERT (10 étapes OK, dont tests e2e). Puis rejeu manuel au navigateur (Chromium, scripts Playwright jetables) sur une instance démarrée sur le port 3400 en E2E_MODE avec une base neuve, arrêtée à la fin. Aucun fichier du dépôt modifié (`git status` vide).

| Critère | Résultat | Preuve |
|---|---|---|
| CA-1 liste vide | OK | Compte neuf, `/app` : « Aucun trade pour l'instant. Notez le premier ci-dessus. » visible, 0 trade. |
| CA-2 (révisé) long, +20,00 | OK | Option sélectionnée par défaut : « Achat puis revente (long) ». Saisie `btc/eur`, 100 → 110, quantité 2, frais vides, sans toucher au sens : ligne « BTC/EUR · Long · 08/12/2026 +20,00 », toujours là après rechargement. |
| CA-3 (révisé) short, −20,00 | OK | « Vente à découvert (short) », 100 → 110, quantité 2 : ligne « ETH/EUR · Short · 08/12/2026 −20,00 ». |
| CA-4 validation | OK | Paire vide → « La paire est obligatoire. » ; prix d'entrée 0 → « Le prix d'entrée doit être supérieur à zéro. » ; prix de sortie 0 → message équivalent ; date 2999-01-01 → « La date ne peut pas être dans le futur. ». À chaque fois la liste reste à 2 trades et le reste de la saisie (paire, quantité, raison, date) est conservé. |
| CA-5 modification | OK | Formulaire prérempli (BTC/EUR, achat, 100, 110, 2, frais vides, 2026-12-08) ; prix de sortie 95, Enregistrer : retour à `/app`, résultat −10,00. |
| CA-6 suppression | OK | « Supprimer » puis « Annuler » : 3 trades ; « Confirmer la suppression » : 2 trades, le trade reste absent après rechargement. |
| CA-7 isolation en lecture | OK | Bob : liste vide, bilan vide, adresse de modification du trade d'Alice → « Page introuvable », aucun « SECRET » dans le HTML reçu. |
| CA-8 requêtes forgées | OK | Rejoué 3 fois. Identifiant d'Alice injecté dans le formulaire de modification de Bob → « Ce trade est introuvable. » ; même requête rejouée brute → même erreur ; suppression forgée (formulaire, puis rejeu brut) → sans effet. Trade d'Alice intact (+19,00, sortie 110, frais 1), trade de Bob intact. Rejeu sans session → redirection vers `/connexion`. |
| CA-9 bilan vide | OK | « Notez au moins un trade pour voir votre bilan. » avec lien « Noter un trade » vers `/app`. |
| CA-10 (révisé) bilan et rapport | OK | +20, −10, +30 : 3 trades, +40,00, 67 %, +25,00, −10,00, rapport 2,50. Après suppression du perdant : rapport « — ». Perdant et neutre seuls : « — ». Cas mixte (−10, 0, +10, −3 dû aux seuls frais) : 25 %, perte moyenne −6,50, rapport 1,54. Mention « Montants supposés dans une même monnaie, frais déduits quand vous les avez saisis. » visible. |
| CA-11 (révisé) tableau par erreur | OK | Titre « Résultat de vos trades, par erreur notée » visible ; deux lignes seulement : « Pas de plan / 2 / −15,00 » et « Sans erreur notée / 1 / +20,00 ». |
| CA-12 limite de 20 | OK | 21ᵉ ajout refusé : « Le plan gratuit est limité à 20 trades. Passer au plan Pro » (lien vers `/app/abonnement`), 20 trades après rechargement ; suppression d'un trade puis ajout accepté, 20 trades. |
| CA-13 Pro puis résiliation | OK | Texte « Jusqu'à 20 trades. Le plan Pro lève cette limite. » ; paiement simulé → plan Pro, 21ᵉ trade accepté ; résiliation → plan Gratuit, 21 trades visibles, ajout refusé. La modification d'un trade existant reste possible. |
| CA-14 pages protégées | OK | Sans session, `/app`, `/app/bilan`, `/app/trades/<id>`, `/app/compte`, `/app/abonnement` → `/connexion` ; export des données → 307. |
| CA-15 (nouveau) frais payés | OK | Long 2 unités, 100 → 101, frais 2,40 : −0,40 ; bilan : taux 0 %, total −0,40, perte moyenne −0,40. Même trade, frais vides : +2,00. Frais `-1`, `abc`, `1,123456789`, `1e3`, `−1` : « Les frais doivent être un nombre positif ou nul (8 décimales au plus). » affiché sous le champ, champ marqué invalide, rien d'ajouté, paire / raison / valeur saisie conservées. Aussi vus : short avec 0,5 de frais → +9,50 ; frais 0 → +20,00 ; frais égaux au gain → 0,00 (neutre) ; « 1 000,5 » accepté → −980,50. |
| CA-16 (nouveau) textes et aides | OK | Accueil : « Le gain ou la perte est calculé pour vous, frais déduits quand vous les saisissez. Les positions vendeuses sont prises en charge. » ; ni « vrai résultat » ni « ce que chacune vous a coûté » ; limite « Il ne compte pas les coûts de financement ni la liquidation des positions à effet de levier, et ne fait pas votre déclaration fiscale. » ; réponse « Non. Journal Crypto ne calcule pas de plus-value imposable… ». Formulaire : les trois aides (Paire, Quantité, Frais payés) au texte exact et visibles, exemple `BTC/EUR`, libellés « Date de clôture » (plus de « Date » seul), « Frais payés (facultatif) », « Sens de la position » avec ses deux choix. `/cgu` : phrase révisée présente, version 2026-12.2 (auparavant 2026-12). |

### Point d'attention demandé : le formulaire de modification montre toujours les valeurs enregistrées
Tous les cas passent.
- **Après une modification** (sortie 150, frais 1,5, sens short, erreur « Émotion », raison) : la réouverture montre exactement ces valeurs.
- **Saisie abandonnée par « Annuler »** (sortie 999, frais 77, sens, raison) : la réouverture montre 150 / 1,5 / short / raison enregistrée.
- **Saisie abandonnée par retour arrière du navigateur** : mêmes valeurs enregistrées à la réouverture.
- **Retour arrière puis « suivant »** : valeurs enregistrées.
- **Erreur de validation** (sortie 0, frais −3) puis « Annuler » ou retour arrière : valeurs enregistrées à la réouverture, aucun message ni champ marqué en erreur.
- **Après enregistrement, retour arrière vers le formulaire** : nouvelle valeur (160).
- **Trade modifié dans un autre onglet** : le premier onglet, liste non rechargée, ouvre le formulaire avec la nouvelle valeur (170).
- **Rechargement de la page après une saisie non enregistrée** : valeur enregistrée.
- **Frais vidés** : champ vide à la réouverture.
- **Très petites et très grandes valeurs** (0,00000001 ; 999999999999,99999999) : reprises à l'identique, résultat inchangé après réenregistrement.

### Cas limites
- **Champs vides** : chaque champ obligatoire a son message.
- **Valeurs trop longues** : paire de 21 caractères et raison de 501 caractères refusées par le serveur, même en retirant la limite du champ.
- **Caractères spéciaux** : `<b>"é'&` et une raison contenant `<script>` sont affichés comme du texte.
- **Double clic sur « Ajouter »** : un seul trade créé.
- **Décimal exact et arrondi** : 0,1 → 0,4 donne +0,30 ; +0,004 s'affiche 0,00.
- **Clavier** : tabulation Paire → Sens → Prix d'entrée → Prix de sortie → Quantité → Frais payés → Date ; contour de focus visible sur « Frais payés » ; Entrée dans ce champ envoie le formulaire (−0,40 obtenu). Le champ est relié à son aide et à son erreur (`aria-describedby="aide-fees erreur-fees"`, erreur en `role=alert`).
- **375 px** : accueil, `/app` (avec et sans erreurs), formulaire de modification et bilan sans débordement ni élément hors écran ; aides entières ; champ « Frais payés » 277×46 px ; modification faite à cette largeur ; carte « Rapport gain/perte » et titre du tableau visibles.
- **Console du navigateur** : aucune erreur sur les parcours, hormis le 401 que le navigateur journalise quand une connexion est refusée (attendu).
- **Accueil** : prix « 5 € par mois » et « Jusqu'à 20 trades », identiques à l'app ; aucun témoignage ni chiffre client ; chaque promesse correspond à une fonction vue marcher.
- **`/app/compte`** : export avec les deux trades du compte, frais compris (`"fees":"2.40000000","result":"-0.40"`), rien de l'autre compte, ni jeton ni mot de passe. Après suppression : `/app` → `/connexion`, connexion refusée, réinscription avec la même adresse → 0 trade.
- **Code** : pas de secret en dur, pas de `console.log` ; les seuls « TODO » sont les champs légaux « [À COMPLÉTER] » du socle (voir « Non couvert »).

## Défauts
1. [mineur] Le test e2e de CA-11 ne vérifie pas la partie révisée du critère — `e2e/trades.spec.ts`, test « CA-11 » : aucune assertion sur le titre « Résultat de vos trades, par erreur notée » (la chaîne n'apparaît nulle part dans `e2e/`). Attendu : le test échoue si le titre change. Observé : seules les lignes du tableau sont vérifiées. Le titre est bien affiché, vu à la main.
2. [mineur] Le test e2e « rouvrir un trade déjà modifié… » ne couvre pas le retour arrière du navigateur — il vérifie la réouverture après enregistrement et après « Annuler », pas après `goBack()` ni après une erreur de validation. Attendu : ces cas protégés contre une régression. Observé : ils fonctionnent, mais seul le rejeu manuel le prouve.
3. [mineur] Frais « 2,40 » réaffichés « 2,4 » dans le formulaire de modification — noter un trade avec 2,40 de frais, l'ouvrir : le champ montre « 2,4 ». Même valeur, zéro final perdu ; le résultat est correct.
4. [mineur] Accueil, bénéfice « Un bilan honnête » : « Quatre chiffres » — le bilan affiche désormais aussi le rapport gain/perte. Rien de faux ni de promis à tort, et la spec ne demandait pas de modifier ce texte ; il est seulement en retard sur l'écran.
5. [mineur] Trade inexistant ou appartenant à un autre : la page « Page introuvable » s'affiche bien, mais la réponse HTTP est 200 et non 404 (`/app/trades/<uuid inconnu>` et `/app/trades/abc`). Sans effet pour l'utilisateur, et ces pages sont hors indexation.

## Non couvert
- « Un trade enregistré avant cette révision a des frais à zéro » : pas de base antérieure à la révision pour l'observer. Seule lecture : la migration `drizzle/0002_abandoned_tattoo.sql` ajoute `fees numeric(28,8) DEFAULT '0' NOT NULL` avec une contrainte `>= 0`.
- Paiement réel Stripe et envoi réel d'e-mails : testés en simulation seulement (E2E_MODE, boîte d'envoi locale).
- États « Chargement… » : trop brefs en local pour être observés.
- Pages légales : toujours en brouillon (champs « [À COMPLÉTER] », bandeau visible sur `/cgu`, `/confidentialite`, `/mentions-legales`). À remplir avant la mise en production ; hors périmètre de cette révision.
- Navigateurs autres que Chromium, et lecteur d'écran réel : seuls les attributs d'accessibilité ont été vérifiés.
- Décalage de fuseau horaire sur la date de clôture (tolérance « jusqu'au lendemain en temps universel ») : non rejoué.

<!-- Après la passe de finition et le correctif des formulaires, tour 1 -->
# QA journal-crypto — 2026-12-09
Verdict : LIVRABLE (sous réserve des mentions légales à compléter par l'humain, voir Défauts)

Gate : `npm run gate` dans `/home/user/ajc_11/apps/journal-crypto` a donné « GATE: VERT ». Les 10 étapes sont vertes : tests non neutralisés, critères couverts, secrets, dépendances, types, lint, migrations, tests unitaires et couverture, build, e2e.

Relecture des tests e2e (`/home/user/ajc_11/apps/journal-crypto/e2e/*.spec.ts`) : ils ne trichent pas. Ils vérifient les textes et montants affichés (`+20,00`, `−20,00`, `67 %`, `2,50`, `—`), la conservation de la saisie, le « Page introuvable » du second compte, les requêtes forgées sur `input[name=id]`, les 20 trades, le passage Pro et la résiliation.

J'ai aussi rejoué les parcours moi-même avec Playwright sur `next start -p 3200`, base embarquée neuve, deux comptes. Les scripts sont dans `/tmp/claude-0/s/865376795802/scratchpad/qa/`. J'ai arrêté le serveur à la fin.

| Critère | Résultat | Preuve |
|---|---|---|
| CA-1 | OK | Sur un compte neuf, « Aucun trade pour l'instant » est visible (mon script, 2e exécution). Le gate e2e passe aussi. |
| CA-2 | OK | « BTC/EUR · Long · +20,00 » observé. Le sens par défaut est `achat`. Un double clic sur « Ajouter » n'a créé qu'un seul trade. |
| CA-3 | OK | Le gate e2e (CA-3) est vert : Short, `−20,00`, et `+19,00` pour une vente rachetée plus bas. Je n'ai pas rejoué ce cas moi-même. |
| CA-4 | OK | Observé : champs vides, prix à zéro ou non numérique, date future et 9 décimales donnent chacun un message sous le champ. Rien n'est ajouté. |
| CA-5 | OK | Modifier un trade, saisir un prix de sortie de 111 puis enregistrer a donné le résultat `+110,80` (frais déduits) dans la liste. |
| CA-6 | OK (gate e2e) | Le parcours « Annuler, puis Confirmer la suppression, puis rechargement » est vert dans le gate. Je ne l'ai pas rejoué à la main. |
| CA-7 | OK | Le 2e compte voit une liste vide et un bilan vide, et obtient « Page introuvable » sur l'URL du trade du 1er. |
| CA-8 | OK | J'ai rejoué avec les cookies de Bob l'action serveur capturée chez Alice, avec l'identifiant d'Alice et un prix modifié. Réponse « Ce trade est introuvable. », et le trade d'Alice est inchangé. |
| CA-9 | OK | Le bilan d'un compte sans trade affiche « Notez au moins un trade pour voir votre bilan. » |
| CA-10 | OK partiel | Observé sur un bilan réel : arrondi, taux 50 %, gain moyen `+7,45`, perte moyenne et rapport `—` (sans perdant), phrase du rapport présente. Les trois cas à `+20/−10/+30` sont couverts par le gate e2e vert. |
| CA-11 | OK (gate e2e) | Le tableau « Résultat de vos trades, par erreur notée » et la ligne « Sans erreur notée » (6 trades, `+22,35`) sont observés. Les lignes « Pas de plan » à `−15,00` et `+20,00` ne sont vues que dans le gate e2e. |
| CA-12 | OK (gate e2e) | Le e2e remplit 20 trades, vérifie le refus du 21e avec lien vers l'abonnement, puis la suppression qui libère une place. Je ne l'ai pas rejoué à la main. |
| CA-13 | OK (gate e2e) | Le e2e couvre le paiement simulé, le 21e trade accepté, la résiliation (21 trades gardés) et le refus d'un nouvel ajout. Je ne l'ai pas rejoué à la main. |
| CA-14 | OK | Sans session, `/app`, `/app/bilan`, `/app/compte`, `/app/abonnement` et `/app/trades/<uuid>` (ou une valeur invalide) renvoient vers `/connexion`. |
| CA-15 | OK partiel | Observé : frais `0,1` sur un trade 0,1 → 0,3 donne `+0,10`. Frais vides = 0. Le e2e vert couvre `−0,40`, `0 %`, `+2,00`, et le refus de `-1` et `abc`. |
| CA-16 | OK | Texte de `/` relevé : « frais déduits quand vous les saisissez », positions vendeuses, limite sur les coûts de financement et la liquidation, réponse « Non. » pour les impôts. Absents : « vrai résultat » et « ce que chacune vous a coûté ». Les aides et l'exemple `BTC/EUR` sont vérifiés par le gate e2e. |

Autres vérifications observées :
- **Mobile 375 px** : aucun débordement horizontal sur `/`, `/app`, `/app/bilan`, `/app/abonnement`, `/app/compte`, `/cgu`, `/connexion`, `/inscription`. L'ajout d'un trade fonctionne.
- **Console navigateur** : aucune erreur sur tous mes parcours.
- **Limites côté serveur** : en retirant `maxlength` du formulaire, une paire de 25 caractères et une raison de 600 caractères sont refusées avec leur message. `1e30` est refusé.
- **Caractères spéciaux** : `é'"<b>&;--` et `' OR 1=1;-- 🚀` sont enregistrés et affichés comme du texte (paire mise en majuscules).
- **Page d'accueil** : prix de 5 €/mois et 20 trades gratuits corrects. Aucun témoignage ni chiffre inventé. Chaque promesse a été vue fonctionner : calcul, sens, erreurs, bilan.
- **`/app/compte`** : l'export JSON contient le trade créé pendant mes parcours et aucune donnée du second compte. Pour un visiteur non connecté, il répond 307. Après suppression du compte (mot de passe et case cochée), `/app` renvoie vers `/connexion` et la connexion échoue avec « E-mail ou mot de passe incorrect ». Le compte d'un autre utilisateur est intact.
- **Code** : pas de `console.log` ni de secret en dur. Les seuls `TODO` sont les marqueurs `[À COMPLÉTER]` de `/home/user/ajc_11/apps/journal-crypto/src/legal/config.ts`.

## Défauts
1. [mineur, à signaler à l'humain avant le lancement] Mentions légales, CGU et confidentialité contiennent encore `[À COMPLÉTER]` : éditeur, adresse, immatriculation, TVA, directeur de publication, contact, hébergeur, médiateur. Les pages se déclarent « brouillon ». Ce sont des informations que seul l'humain peut fournir, et elles sont obligatoires avant une mise en ligne publique.
2. [mineur] Après suppression d'un compte, je n'ai pas lu la base pour confirmer la disparition des lignes. J'ai seulement vu que la connexion échoue et que la session est invalide.

## Non couvert
- CA-3, CA-6, CA-12 et CA-13, la liste complète du CA-10, la ligne « Pas de plan » du CA-11, ainsi que le refus des frais négatifs ou non numériques (CA-15), ne sont observés que via le gate e2e vert de cette exécution. Je ne les ai pas rejoués à la main.
- Pas de test sur un vrai Postgres ni sur Stripe : le paiement est simulé et la base est embarquée (PGLite).
- Les e-mails ne sont lus que dans la boîte de test locale (`/api/dev/outbox`). Pas de test avec Resend.
- Pas de vérification de la lisibilité sur d'autres navigateurs que Chromium.
