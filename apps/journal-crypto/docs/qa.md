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
