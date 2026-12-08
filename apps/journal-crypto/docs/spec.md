Statut : validé

# Journal Crypto — spec

S'appuie sur le socle pour les comptes, les e-mails de compte, l'abonnement et l'isolation par utilisateur. Seul ce qui est propre au produit est spécifié ici. La fonction d'exemple « projets » du socle est remplacée par les trades.

## Parcours

**Noter un trade.** L'utilisateur connecté arrive sur `/app`. Il remplit le formulaire (paire, sens, prix d'entrée, prix de sortie, quantité, date, raison, erreur éventuelle) et valide. Le trade apparaît en tête de sa liste avec son résultat calculé. Il peut ouvrir un trade pour le corriger, ou le supprimer.

**Voir son bilan.** Depuis `/app`, il ouvre « Bilan ». Il voit son résultat total, son taux de réussite, son gain moyen, sa perte moyenne, puis ce que chaque type d'erreur lui a rapporté ou coûté.

**Plan gratuit et abonnement.** Au 21ᵉ trade, l'ajout est refusé avec un message qui renvoie vers la page d'abonnement (celle du socle). Une fois abonné, il peut ajouter sans limite. S'il résilie, ses trades restent ; il ne peut plus en ajouter tant qu'il en a 20 ou plus. La limite compte les trades existants, pas ceux qui ont été créés un jour : supprimer un trade libère une place.

## Règles de calcul

- Un trade est noté une fois clôturé : le prix de sortie est obligatoire.
- Résultat d'un achat : (prix de sortie − prix d'entrée) × quantité. Résultat d'une vente (à découvert) : (prix d'entrée − prix de sortie) × quantité.
- Un trade est gagnant si son résultat est supérieur à zéro, perdant s'il est inférieur à zéro, neutre s'il est égal à zéro. Le résultat d'un trade est arrondi au centime, et c'est ce montant qui sert partout : un trade à +0,004 s'affiche `0,00`, compte comme neutre, et le total du bilan est la somme des résultats affichés dans la liste.
- Taux de réussite : trades gagnants ÷ nombre total de trades, en pourcentage arrondi à l'entier.
- Gain moyen : moyenne des résultats des trades gagnants. Perte moyenne : moyenne des résultats des trades perdants.
- Les résultats sont affichés avec deux décimales, précédés de `+` ou `−`, sans symbole de devise. Les montants sont additionnés tels quels : l'app suppose que tous les trades sont exprimés dans la même monnaie (USDT, USD ou EUR), et le dit à l'écran. Les frais et l'effet de levier ne sont pas pris en compte.
- Les calculs sont faits en décimal exact, pas en nombres flottants : 0,1 + 0,2 doit donner 0,30.

## Écrans

**`/app` — Mes trades**
- On y voit : le formulaire d'ajout, puis la liste des trades du plus récent au plus ancien (date, paire, sens, résultat coloré, erreur s'il y en a une), et les liens « Bilan », « Abonnement », « Se déconnecter ».
- On peut : ajouter un trade, ouvrir un trade pour le modifier, supprimer un trade (avec confirmation).
- Vide : « Aucun trade pour l'instant. Notez le premier ci-dessus. »
- Chargement : « Chargement… » à la place de la liste.
- Les libellés des prix sont « Prix d'entrée » et « Prix de sortie », sans symbole de monnaie : l'utilisateur saisit dans son unité de compte habituelle.
- Erreur : chaque champ invalide affiche son message sous le formulaire, la saisie est conservée ; limite du plan gratuit atteinte : message avec lien vers `/app/abonnement`.

**`/app/trades/<id>` — Modifier un trade**
- On y voit : le même formulaire, prérempli.
- On peut : enregistrer (retour à `/app`) ou annuler.
- Erreur : mêmes messages de validation ; trade inexistant ou appartenant à un autre : page « introuvable ».

**`/app/bilan` — Mon bilan**
- On y voit : nombre de trades, résultat total, taux de réussite, gain moyen, perte moyenne ; puis un tableau par type d'erreur (nombre de trades, résultat cumulé), avec une ligne « Sans erreur notée » ; la mention « Montants supposés dans une même monnaie, hors frais ».
- Vide : « Notez au moins un trade pour voir votre bilan. », avec un lien vers `/app`.
- Chargement : « Chargement… ».

**`/app/abonnement`** — écran du socle. Seul le texte du plan gratuit change : « Jusqu'à 20 trades. Le plan Pro lève cette limite. »

**`/`** — page d'accueil du socle, renommée « Journal Crypto » avec la promesse du brief.

## Données

**Trade** (appartient à un utilisateur ; supprimé avec son compte)

| Champ | Type | Règles |
|---|---|---|
| paire | texte | obligatoire, 1 à 20 caractères, enregistrée en majuscules (ex. `BTC/USDT`) |
| sens | `achat` ou `vente` | obligatoire |
| prix d'entrée | décimal | obligatoire, strictement positif |
| prix de sortie | décimal | obligatoire, strictement positif |
| quantité | décimal | obligatoire, strictement positive |
| date | date | obligatoire, pas dans le futur ; par défaut aujourd'hui. Le serveur ignore le fuseau de l'utilisateur : il accepte jusqu'au lendemain en temps universel. |
| raison | texte | facultative, 500 caractères au plus |
| erreur | une valeur parmi : aucune, pas de plan, sortie trop tardive, position trop grosse, émotion | par défaut : aucune |

Les décimaux acceptent la virgule ou le point, et jusqu'à 8 décimales (les petites cryptomonnaies ont des prix très bas).

Lecture et écriture : uniquement par le propriétaire du trade. Aucune donnée n'est publique. Le résultat n'est pas stocké : il est calculé à partir des champs.

## Critères d'acceptation

- CA-1 : Étant donné un utilisateur connecté sans trade, quand il ouvre `/app`, alors il voit « Aucun trade pour l'instant ».
- CA-2 : Étant donné un utilisateur connecté, quand il note un achat de 2 BTC/USDT entré à 100 et sorti à 110, alors le trade apparaît dans sa liste avec le résultat `+20,00`.
- CA-3 : Étant donné un utilisateur connecté, quand il note une vente de 2 unités entrée à 100 et sortie à 110, alors le trade apparaît avec le résultat `−20,00`.
- CA-4 : Étant donné le formulaire d'ajout, quand il valide avec une paire vide, un prix à zéro ou une date future, alors un message d'erreur s'affiche pour le champ concerné, rien n'est ajouté à la liste et le reste de sa saisie est conservé.
- CA-5 : Étant donné un trade existant, quand il l'ouvre, change le prix de sortie et enregistre, alors la liste affiche le nouveau résultat.
- CA-6 : Étant donné un trade existant, quand il le supprime et confirme, alors il disparaît de la liste.
- CA-7 : Étant donné deux utilisateurs, quand le premier note un trade, alors le second ne le voit ni dans sa liste ni dans son bilan, et obtient « introuvable » s'il ouvre l'adresse de modification de ce trade.
- CA-8 : Étant donné deux utilisateurs, quand le second envoie directement au serveur une demande de modification ou de suppression du trade du premier, alors le trade du premier est inchangé.
- CA-9 : Étant donné un utilisateur sans trade, quand il ouvre `/app/bilan`, alors il voit « Notez au moins un trade pour voir votre bilan ».
- CA-10 : Étant donné trois trades de résultats +20, −10 et +30, quand il ouvre le bilan, alors il voit 3 trades, résultat total `+40,00`, taux de réussite `67 %`, gain moyen `+25,00`, perte moyenne `−10,00`.
- CA-11 : Étant donné un trade à −10 noté « pas de plan », un trade à −5 noté « pas de plan » et un trade à +20 sans erreur, quand il ouvre le bilan, alors la ligne « Pas de plan » affiche 2 trades et `−15,00`, et la ligne « Sans erreur notée » affiche 1 trade et `+20,00`.
- CA-12 : Étant donné un utilisateur au plan gratuit avec 20 trades, quand il tente d'en ajouter un 21ᵉ, alors l'ajout est refusé avec un message mentionnant la limite de 20 trades et un lien vers l'abonnement, et la liste compte toujours 20 trades ; quand il supprime alors un trade puis en ajoute un nouveau, alors l'ajout est accepté et la liste compte 20 trades.
- CA-13 : Étant donné cet utilisateur, quand il passe au plan Pro (paiement simulé), alors il peut ajouter le 21ᵉ trade ; quand il résilie ensuite, alors ses 21 trades restent visibles et un nouvel ajout est refusé.
- CA-14 : Étant donné un visiteur non connecté, quand il ouvre `/app`, `/app/bilan` ou l'adresse d'un trade, alors il est renvoyé vers la page de connexion.

## Dépendances

Aucun service ni paquet à ajouter au socle. Les décimaux exacts (CA-2, CA-3, CA-10, CA-11) sont assurés par le type `numeric` de Postgres, déjà fourni : les calculs se font en base.

## Variables d'environnement

Aucune nouvelle. Celles du socle : `APP_URL`, `AUTH_SECRET`, `DATABASE_URL`, `RESEND_API_KEY`, `MAIL_FROM`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` (le tarif à 5 € par mois créé dans Stripe), `TRUSTED_PROXIES`.

## Plus tard

- Import d'un fichier d'historique exporté d'une plateforme d'échange.
- Trades encore ouverts, frais, effet de levier.
- Plusieurs monnaies de compte avec conversion.
- Filtre du bilan par période ou par paire, courbe du résultat cumulé.
- Liste d'erreurs personnalisable.
- Rappel par e-mail quand rien n'a été noté depuis une semaine (lié à l'hypothèse à risque n° 1 du brief).
