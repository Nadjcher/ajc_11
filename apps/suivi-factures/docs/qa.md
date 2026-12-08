# QA suivi-factures — 2026-12-08
Verdict : LIVRABLE

Gate : `npm run gate` relancé par mes soins, GATE: VERT (aucun test neutralisé, critères couverts, secrets, audit, types, lint, migrations, vitest + couverture, build, e2e). Le dépôt est resté propre (seul `docs/expert.md` non suivi, qui n'est pas de moi). Les tests e2e ne trichent pas : CA-9 et CA-10 comparent le texte complet, caractère par caractère, au modèle de la spec, CA-13 forge des requêtes et CA-14 déroule tout le parcours du plan. Tous les parcours ci-dessous ont été rejoués par moi dans Chromium sur `next start` (port 3400, jour courant Paris = 8 décembre 2026).

| Critère | Résultat | Preuve |
|---|---|---|
| CA-1 | OK | Compte neuf : « Aucune facture pour l'instant. Enregistrez la première ci-dessus. », en attente `0,00 €`, en retard `0,00 €`. Liens Abonnement, Mon compte et Se déconnecter présents. |
| CA-2 | OK | `F-2026-014`, Atelier Nord, 1200, émise aujourd'hui, échéance +30 j. La liste affiche « En attente », `1 200,00 €`, échéance 07/01/2027. Total en attente `1 200,00 €`. |
| CA-3 | OK | 450,50 €, émise -42 j, échue -12 j : « En retard », « 12 jours de retard » (échéance 26/11/2026), total en retard `450,50 €`. Échéance aujourd'hui : « En attente », sans jours de retard. Échéance hier : « En retard », « 1 jour de retard ». |
| CA-4 | OK | Client vide : « Le client est obligatoire. ». Montant 0 : « Le montant doit être supérieur à zéro. ». Échéance < émission : « La date d'échéance ne peut pas précéder la date d'émission. ». Dans chaque cas : seul le champ fautif porte `aria-invalid`, il est relié au message par `aria-describedby` (`role=alert`), la saisie est conservée, rien n'est ajouté. |
| CA-5 | OK | Encaissement à la date du jour : « Encaissée », « payée le 08/12/2026 », plus de jours de retard, montant sorti du total en retard (399,99 → 99,99). Date future : « La date de paiement ne peut pas être dans le futur. ». Date avant émission : « La date de paiement ne peut pas précéder la date d'émission. ». Dans les deux cas la facture reste « En retard ». |
| CA-6 | OK | Facture en attente, échéance et émission modifiées (échéance -3 j) : « En retard », « 3 jours de retard ». Suppression avec confirmation : annulable, la facture disparaît de la liste et des totaux. |
| CA-7 | OK | `?statut=retard` : les 2 factures en retard. `attente` : les 2 en attente. `encaissee` : l'encaissée. Toutes : 5 factures, les retards en tête, l'encaissée en dernier. Le filtre survit au rechargement ; la valeur inconnue `statut=bidule` affiche toutes les factures. |
| CA-8 | OK | 1000 + 250,25, 300 + 99,99, une encaissée de 5000 : en attente `1 250,25 €`, en retard `399,99 €`, identiques sous les 4 filtres. |
| CA-9 | OK | Compte « Camille Roux », `F-2026-014`, échue il y a 12 jours. « Rappel courtois » coché par défaut. J'ai comparé le texte affiché, après normalisation des espaces insécables, au bloc de `docs/spec.md` rempli avec les mêmes valeurs : strictement identique. Le texte est identique après rechargement. Mention « Ce texte est un modèle de courrier, pas un acte juridique. » visible, zone en lecture seule. |
| CA-10 | OK | « Relance ferme » : texte strictement identique au bloc ferme de la spec, avec « en retard de 12 jours » dans l'objet et dans le corps. Facture échue hier : « en retard de 1 jour » dans l'objet et dans le corps. « Copier » met le texte exact dans le presse-papiers et le bouton affiche « Copié » ; il redevient « Copier » après environ 2 s. Les flèches du clavier changent de ton. |
| CA-11 | OK | Facture en attente ou encaissée : pas de lien « Relancer » dans la liste. Adresse directe `/relance` : « Cette facture n'est pas en retard : rien à relancer. », 0 zone de texte, 0 bouton « Copier ». |
| CA-12 | OK | Le compte B a une liste vide et des totaux à `0,00 €`. L'adresse de modification et l'adresse de relance des 4 factures de C affichent « Page introuvable ». Visiteur anonyme : `/app`, `/app/compte`, `/app/abonnement`, modification, relance et export renvoient tous vers `/connexion`. |
| CA-13 | OK | B capture ses propres actions serveur (encaisser, modifier, supprimer) puis les rejoue avec l'identifiant de chacune des 4 factures de C (12 requêtes). Les 12 reçoivent un statut 200, mais C se retrouve strictement inchangé : mêmes 4 lignes, mêmes totaux. |
| CA-14 | OK | Plan gratuit, 10 factures dont 1 encaissée : la 11ᵉ est refusée avec « Le plan gratuit est limité à 10 factures. Passer au plan Pro » (lien vers `/app/abonnement`), saisie conservée. Un double clic sur « Ajouter » à la limite n'ajoute rien. Après suppression d'une facture, l'ajout passe. Paiement simulé : plan « Pro » et 11ᵉ facture acceptée. Résiliation : plan « Gratuit », les 11 factures restent, un nouvel ajout est refusé. Texte de la page d'abonnement : « Jusqu'à 10 factures. Le plan Pro lève cette limite. » |
| CA-15 | OK | `/` : nom « Suivi Factures », promesse exacte en h1, 3 fonctions, 5 limites (pas d'émission de facture, pas d'envoi de la relance, pas de connexion bancaire, TVA et acomptes et autres devises, pas un acte juridique), Gratuit 0 € « jusqu'à 10 factures » et Pro « 4 € par mois » « factures illimitées ». « Commencer gratuitement » mène à `/inscription`. Aucun témoignage ni chiffre inventé. Chaque promesse correspond à une fonction que j'ai vue marcher. La page des CGU affiche aussi 4 € par mois. |

## Autres vérifications demandées
- **Cohérence des dates** : liste en `JJ/MM/AAAA`, relance en toutes lettres (« 26 novembre 2026 », « 7 décembre 2026 »). Le calcul des jours et les bornes sont corrects (échéance = aujourd'hui → attente, hier → 1 jour de retard). Le formulaire pré-remplit la date d'émission avec la date de Paris.
- **Validations** :
  - Refusés : émission dans le futur, montant `1,234`, `-5` ou `abc`, `10000000` (« Le montant ne peut pas dépasser 9 999 999,99 € »), client de 81 caractères (« Le client dépasse 80 caractères. »).
  - Acceptés : `9999999,99` et `450,50` (virgule ou point).
  - Les champs ont `maxlength` côté client, le serveur re-vérifie (testé en retirant `maxlength`).
- **Double clic** sur « Ajouter » avec une saisie valide : une seule facture créée. Entrée au clavier dans le formulaire : ajout.
- **375 px** : `scrollWidth` égal à 375 sur `/`, `/app`, `/app/compte`, `/app/abonnement` et la relance. Aucun élément ne déborde, même avec un client de 80 « É », un numéro de 40 « N » et 9 999 999,99 €. Les captures sont lisibles.
- **Clavier** : ordre de tabulation logique, anneau de focus visible (contour 2 px), radios des tons au clavier, erreurs annoncées (`role=alert`, `aria-invalid`, `aria-describedby`).
- **Console navigateur** : 0 erreur sur tous les parcours.
- **Export** (`/app/compte/export`) : 4 factures de C avec le montant et les dates, aucune donnée de B ni son adresse. La page de confidentialité mentionne les noms de clients comme donnée de tiers.
- **Suppression de compte** : sans mot de passe, « Le mot de passe est obligatoire. » ; sans la case, « Cochez la case pour confirmer la suppression. ». Une fois confirmée : retour à `/`, reconnexion refusée (« incorrect »), export redirigé (307).
- **Code** : aucun `console.log`, aucun `TODO` hors socle légal, aucun secret en dur (gate).

## Défauts
1. [mineur] Pages légales non complétées — `/mentions-legales`, `/cgu` et `/confidentialite` affichent encore « [À COMPLÉTER] » (éditeur, hébergeur, médiateur, droit de rétractation, etc.) sous un bandeau « Brouillon ». C'est prévu par le socle (l'app refuse de démarrer en production tant que ces champs ne sont pas remplis), donc à traiter avant mise en ligne, pas un défaut du produit. Constaté : `src/legal/config.ts`, pages rendues.
2. [mineur] Facture introuvable renvoyée avec un statut HTTP 200 — `GET /app/factures/<id d'un autre compte ou inexistant>` (et `/relance`) affiche bien « Page introuvable » mais avec HTTP 200 (page diffusée en flux). Aucune fuite d'information : même réponse pour « inexistante » et « appartenant à un autre ». Attendu idéal : 404.
3. [mineur] Cibles tactiles basses — à 375 px, les liens « Abonnement » et « Mon compte » de l'en-tête de `/app` font 24 px de haut (< 40 px). Ils restent cliquables, sans débordement.
4. [mineur] Focus perdu après une erreur de formulaire — après un « Ajouter » refusé, `document.activeElement` est `BODY` : le focus n'est pas renvoyé au champ fautif. Le message est annoncé (`role=alert`), le champ est marqué, mais un utilisateur du clavier doit retabuler depuis le début.
5. [mineur] La page `/app/abonnement` ne mentionne pas le prix du plan Pro (« Passer au plan Pro » sans « 4 € par mois »). Écran du socle ; le prix est affiché sur l'accueil et dans les CGU.

## Non couvert
- **Contrôle de l'aléatoire/du jour** : le « jour courant » n'a pu être testé qu'au 8 décembre 2026. Je n'ai pas pu simuler un passage de minuit à Paris (par exemple 23 h 30 UTC) ni un changement d'heure. La logique `today()` et `daysLate` a été lue, pas rejouée à cette frontière.
- **Requêtes forgées** : la reprise d'une action serveur par B avec l'identifiant de C a été vérifiée côté résultat (C inchangé). Je n'ai pas validé séparément que la même requête rejouée sur une facture de B aurait réussi (preuve positive de la forge) ; je n'ai pas non plus forgé de requête sans cookie de session. Le test e2e de comptes couvre l'action envoyée après perte de session ; je ne l'ai pas rejoué.
- **Suppression du compte** : « données disparues » conclu indirectement (connexion refusée, export redirigé). Je n'ai pas inspecté la base.
- **Paiement réel Stripe** : seul le paiement simulé (`/dev/paiement`) a été testé. Le webhook signé, le renouvellement et l'échec de paiement ne l'ont pas été.
- **Autres navigateurs** (Firefox, Safari) et lecteur d'écran : non testés. Le sélecteur de date natif s'affiche selon la locale du navigateur de test (`mm/dd/yyyy`), sans lien avec l'app.
- **Scripts jetables** : conservés dans `/tmp/claude-0/s/604165034838/scratchpad/qa-sf/` avec les captures (`home375.png`, `m-long.png`, `relance.png`, etc.) ; le serveur du port 3400 est arrêté.
