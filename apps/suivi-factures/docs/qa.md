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

---

<!-- Reprise après l'expert, tour 1 -->
# QA suivi-factures — 2026-12-08
Verdict : À CORRIGER

Gate vert et CA-1 à CA-15 tous OK, mais un défaut majeur sur le formulaire de modification : après un retour arrière du navigateur qui suit une navigation complète, les champs de date ne montrent plus les valeurs enregistrées, et « Enregistrer » les écrit en base (défaut 1).

Les contrôles ont été rejoués par scripts Playwright (Chromium) sur `http://localhost:3400` (E2E_MODE, base neuve). Trois échecs initiaux venaient de mes scripts (lecture avant affichage) et passent une fois rejoués en attendant la page ; le seul échec réel est le défaut 1.

| Critère | Résultat | Preuve |
|---|---|---|
| Gate | OK | `npm run gate` → les 10 étapes « OK », `GATE: VERT`, code de sortie 0. |
| Tests e2e (tricherie ?) | OK | Lecture de `e2e/factures.spec.ts`, `abonnement.spec.ts`, `accueil.spec.ts` : chaque CA a un test à son nom, avec assertions sur le résultat visible (textes exacts, totaux, presse-papiers lu, facture d'autrui relue après requête forgée). Aucun test neutralisé. Limite : le test « une saisie abandonnée… » ne couvre que les navigations internes (voir défaut 1). |
| CA-1 | OK | Compte neuf : « Aucune facture pour l'instant. Enregistrez la première ci-dessus. », totaux `0,00 €` et `0,00 €`. |
| CA-2 | OK | F-2026-014 / Atelier Nord / 1200 / échéance J+30 : ligne « En attente », `1 200,00 €` (espace insécable), total en attente `1 200,00 €`, pas de « Relancer ». Persistant après rechargement. |
| CA-3 | OK | 450,50 € échue il y a 12 jours : « En retard », « 12 jours de retard », total en retard `450,50 €`. Échéance aujourd'hui : « En attente ». Échéance hier : « 1 jour de retard ». |
| CA-4 | OK | Client vide, montant 0, échéance antérieure à l'émission : message, `aria-invalid` et contour d'alerte sur le champ, rien ajouté, saisie conservée. Aussi refusés : tout vide, espaces seuls, `-5`, `12,345`, `abc`, `1e3`, `10000000`, émission future, 81/41 caractères envoyés en contournant `maxlength`. Acceptés : `9999999,99`, `1200.5`, `1 200,05 €`, `0,01` (somme exacte `10 002 400,55 €`), balises et émojis affichés tels quels. Double clic sur « Ajouter » : une seule facture. |
| CA-5 (révisé) | OK | Paiement à J+1 : « La date de paiement ne peut pas être dans le futur. », champ marqué, facture toujours « En retard ». Paiement 60 jours avant aujourd'hui pour une facture émise il y a 42 jours : accepté (« payée le 09/10/2026 »), y compris en réenregistrant depuis le formulaire de modification. Encaissement à la date par défaut (aujourd'hui) : « Encaissée », plus de jours de retard, total en retard `0,00 €`. |
| CA-6 | OK | Échéance remplacée par J-3 : « En retard », « 3 jours de retard », total `200,00 €`. Suppression : « Annuler » ne supprime rien ; confirmée, la facture sort de la liste et des totaux, et son adresse donne « Page introuvable ». |
| CA-7 | OK | « En retard » : seules R2, R1 et adresse `?statut=retard` (tient au rechargement). « Encaissées » : P1 seule. « En attente » : A2, A1. « Toutes » : R2, R1, A2, A1, P1. Valeur inconnue : tout. Filtre vide : « Aucune facture dans ce statut. ». |
| CA-8 | OK | 1000 + 250,25 en attente, 300 + 99,99 en retard, 5000 encaissée : `1 250,25 €` et `399,99 €` sous les quatre filtres. |
| CA-9 (révisé) | OK | « Rappel courtois » coché par défaut. Objet `Facture F-2026-014 — Camille Roux — rappel d'échéance` et message identiques au modèle de la spec, caractère pour caractère (`1 200,00 €`, « 26 novembre 2026 », signature « Camille Roux »). Ni « Atelier Nord » ni « Objet : » dans les deux zones. « Pensez à joindre la facture. » et la mention « modèle de courrier » visibles. Identique après rechargement. |
| CA-10 (révisé) | OK | « Relance ferme » : objet et message identiques au modèle, « avec 12 jours de retard ». Échue hier : « avec 1 jour de retard » et conseil « Moins de 8 jours de retard : le rappel courtois suffit en général. » sous le choix du ton (affiché à 7 jours, absent à 8 et 12). « Copier le message » : ce bouton seul affiche « Copié », presse-papiers = message exact sans l'objet. « Copier l'objet » : presse-papiers = objet seul, sans saut de ligne. |
| CA-11 | OK | Aucun « Relancer » sur les factures en attente, à échéance aujourd'hui ou encaissée. Adresse de relance directe des trois : « Cette facture n'est pas en retard : rien à relancer. », ni zone de texte ni bouton de copie. |
| CA-12 | OK | Bob : liste vide, totaux `0,00 €` ; adresses de modification et de relance de la facture d'Alice → « Page introuvable », sans aucune donnée d'Alice dans le HTML. Visiteur : `/app`, `/app?statut=retard`, les deux adresses de facture, `/app/abonnement`, `/app/compte` → `/connexion` ; export refusé (HTTP 401). |
| CA-13 | OK | Trois requêtes de Bob réécrites en vol (son identifiant remplacé par celui d'Alice) : modification et encaissement → « Cette facture est introuvable. », suppression sans effet. Facture d'Alice relue : Client Secret, `777,00 €`, « En retard », 8 jours, non payée. Facture de Bob intacte. |
| CA-14 | OK | 10 factures dont une encaissée : 11ᵉ refusée (« Le plan gratuit est limité à 10 factures. » avec lien `/app/abonnement`), saisie conservée ; encaisser ne libère pas de place, supprimer en libère une. Paiement simulé → « Pro », 11ᵉ et 12ᵉ ajoutées. Résiliation → « Gratuit », 11 factures visibles, ajout refusé. Deux ajouts simultanés à 9 factures (deux onglets) : 10 au total. |
| CA-15 (révisé) | OK | `/` sans session : nom, promesse exacte en h1, trois fonctions, quatre limites dont « Ce n'est pas une mise en demeure formelle et il ne remplace pas un conseil juridique. », FAQ « Qui voit mes factures et le nom de mes clients ? » → « Aucun autre utilisateur. … », Gratuit « Jusqu'à 10 factures », Pro « 4 € par mois » et « Factures illimitées ». Les deux boutons mènent à `/inscription`. Ni témoignage ni chiffre inventé ; « Vous seul. » et « acte juridique » ont disparu de l'accueil et des CGU. |
| Formulaire de modification = valeurs enregistrées | ÉCHEC partiel | 21 scénarios OK : après modification (lien, retour arrière juste après l'enregistrement, `goto`), après « Annuler », après « Retour à mes factures », après retour arrière puis « suivant », après erreur puis abandon (Annuler, retour arrière, rechargement, navigation complète), après encaissement en liste, après modification dans un autre onglet, alternance entre deux factures. ÉCHEC : retour arrière après une navigation complète (défaut 1). |
| Libellé du montant | OK | « Montant à payer (TTC, ou net si vous êtes en franchise de TVA), en € » sur l'ajout et la modification. |
| Relance au clavier | OK | Flèches droite/gauche changent le ton et le texte ; ordre de tabulation radio → objet → « Copier l'objet » → message → « Copier le message » ; Entrée et Espace copient le bon texte ; contour de focus de 2 px sur les deux boutons et les deux zones. Les zones sont en lecture seule (frappe sans effet) et nommées « Objet » et « Message ». |
| 375 px | OK | Aucun débordement sur `/`, `/app` (vide, rempli, erreurs, confirmation de suppression), modification (avec erreur), relance (deux tons, valeurs longues, pendant « Copié »), abonnement, compte, inscription, connexion, pages légales. Les deux boutons de copie (42 et 44 px de haut) et les radios répondent au toucher et copient le bon texte. Voir défaut 2 pour la lisibilité. |
| Presse-papiers refusé | OK | Écriture rejetée : « Copie impossible : sélectionnez le texte et copiez-le à la main. », pas de « Copié ». |
| Export et suppression du compte | OK | `mes-donnees.json` : les 2 factures d'Alice (client, numéro, `1200.50`, dates, paiement), rien de Bob, ni mot de passe ni jeton. Suppression refusée sans mot de passe, sans case, ou avec un mauvais mot de passe ; confirmée → accueil, `/app` → connexion, connexion impossible, export 401. Réinscription à la même adresse : aucune facture. |
| Console du navigateur | OK | Aucune erreur applicative. Deux lignes réseau attendues (400 et 401) lors des mauvais mots de passe saisis exprès. |
| Code | OK | Ni secret, ni `console.log`, ni donnée factice dans `src/` ; « [À COMPLÉTER] » limité aux pages légales (backlog n° 1) ; `/api/dev/outbox` gardé par `devToolsEnabled()`. |

## Défauts

1. [majeur] Après une navigation complète puis un retour arrière, le formulaire de modification affiche de mauvaises dates, et « Enregistrer » les écrit.
   - **Reproduire (cas A, sans rien saisir)** : enregistrer une facture (émission J-10, échéance J+20) ; depuis `/app` cliquer « Modifier » ; ne rien toucher ; taper une autre adresse dans la barre du navigateur (testé avec `/cgu` ; un favori ou un autre site dans le même onglet font la même navigation) ; revenir avec le bouton Précédent.
   - **Attendu** : émission 2026-11-28, échéance 2026-12-28, paiement vide.
   - **Observé** : client, numéro et montant corrects, mais date d'émission = aujourd'hui (2026-12-08) et date d'échéance vide. Ce sont les valeurs du formulaire d'ajout de `/app`, resté caché dans la page.
   - **Cas B** : si des dates avaient été tapées, sans les envoyer, dans le formulaire d'ajout avant de cliquer « Modifier », elles apparaissent dans le formulaire de modification. Un clic sur « Enregistrer » sans rien toucher a fait passer la facture de « En attente, échéance 28/12/2026 » à « En retard, échéance 05/12/2026 ».
   - **Cas C** : page de modification ouverte par son adresse, dates saisies puis abandonnées (émission J-50, échéance J-40, paiement J-1), autre adresse, Précédent : les trois dates abandonnées reviennent alors que le client abandonné, lui, ne revient pas. « Enregistrer » a rendu la facture « Encaissée, payée le 07/12/2026 ».
   - **Ce qui remet les bonnes valeurs** : recharger la page, ou « Annuler » puis rouvrir.
   - **Piste, non vérifiée par un correctif** : les trois champs texte portent `autocomplete="off"`, pas les champs de date ; Chromium restaure donc ces derniers à la restauration de l'historique. Le test e2e existant ne joue que des navigations internes. Le formulaire d'ajout de `/app` restaure de la même façon une échéance abandonnée.

2. [mineur] Sur la relance, l'objet et le message ne se lisent pas en entier sans défilement interne.
   - À 375 px, la zone « Objet » montre « Facture F-2026-014 — Camille F » (243 px visibles sur 576) et la zone « Message » environ 60 % du texte (358 px sur 592).
   - À 1280 px, la signature du rappel courtois est coupée à mi-hauteur (384 px de texte pour 358 px).
   - Attendu : lire le texte avant de le copier, sans faire défiler deux zones. La copie, elle, est complète.

3. [mineur] « Copié » s'efface trop tôt après un second clic.
   - Cliquer « Copier le message », recliquer 1,5 s plus tard : « Copié » disparaît 0,45 s après le second clic au lieu d'environ 2 s (1,99 s mesuré pour un clic unique). Le minuteur du premier clic n'est pas annulé. La copie est correcte.

Défauts du backlog, non aggravés :
- n° 1 : pages légales en brouillon (« À COMPLÉTER » : 5 dans les CGU, 8 en confidentialité, 8 en mentions légales).
- n° 2 : « introuvable » répond HTTP 200.
- n° 3 : libellés des deux radios du ton hauts de 24 px.
- n° 4 : focus après erreur, non revérifié.
- n° 5 : `/app/abonnement` sans prix.

## Non couvert
- Firefox et Safari : seul Chromium est installé. Le défaut 1 tient à la restauration de formulaire du navigateur et peut se comporter autrement ailleurs.
- Chromium piloté sans interface (dates affichées au format `mm/dd/yyyy` du navigateur de test) : le défaut 1 n'a pas été rejoué à la main dans un Chrome ordinaire. La page est servie en `no-store`.
- État « Chargement… » de la liste : trop bref pour être observé.
- Changement de jour à minuit, heure de Paris : non simulable sans modifier l'horloge du serveur ; règle vue seulement par les statuts J-1, J et J+30.
- Paiement et e-mails réels (Stripe, Resend) : simulés en E2E_MODE ; seul le paiement simulé du socle a été joué.
- Limitation du nombre de tentatives de connexion, réinitialisation du mot de passe : socle, couverts par le gate mais non rejoués à la main.
- Lecteur d'écran réel : seuls les rôles, noms accessibles, `role="status"` et `aria-invalid` ont été vérifiés.

Aucun fichier du dépôt modifié ; serveur 3400 arrêté. Scripts, sorties et captures : `/tmp/claude-0/s/604165034838/scratchpad/qa.L4N4/` (captures du défaut 1 : `v1.png`, `v2.png`, `v3.png`).
