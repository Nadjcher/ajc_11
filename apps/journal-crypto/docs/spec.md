Statut : validé

# Journal Crypto — spec

Révision du 8 décembre 2026, après la relecture de l'expert crypto (`docs/expert.md`). Ce qui change par rapport à la version validée : frais déduits du résultat, sens de la position explicite, aides de saisie, bilan reformulé avec le rapport gain/perte, textes de la page d'accueil et des conditions. Les changements sont marqués « (révisé) » ou « (nouveau) ».

S'appuie sur le socle pour les comptes, les e-mails de compte, l'abonnement et l'isolation par utilisateur. Seul ce qui est propre au produit est spécifié ici. La fonction d'exemple « projets » du socle est remplacée par les trades.

## Parcours

**Noter un trade.** L'utilisateur connecté arrive sur `/app`. Il remplit le formulaire (paire, sens de la position, prix d'entrée, prix de sortie, quantité, frais payés s'il les connaît, date de clôture, raison, erreur éventuelle) et valide. Le trade apparaît en tête de sa liste avec son résultat calculé. Il peut ouvrir un trade pour le corriger, ou le supprimer.

**Voir son bilan.** Depuis `/app`, il ouvre « Bilan ». Il voit son résultat total, son taux de réussite, son gain moyen, sa perte moyenne et le rapport entre les deux, puis le résultat de ses trades regroupés par erreur notée.

**Plan gratuit et abonnement.** Au 21ᵉ trade, l'ajout est refusé avec un message qui renvoie vers la page d'abonnement (celle du socle). Une fois abonné, il peut ajouter sans limite. S'il résilie, ses trades restent ; il ne peut plus en ajouter tant qu'il en a 20 ou plus. La limite compte les trades existants, pas ceux qui ont été créés un jour : supprimer un trade libère une place.

## Règles de calcul

- Un trade est noté une fois clôturé : le prix de sortie est obligatoire.
- (révisé) Résultat d'une position longue (achat puis revente) : (prix de sortie − prix d'entrée) × quantité − frais. Résultat d'une position courte (vente à découvert) : (prix d'entrée − prix de sortie) × quantité − frais.
- (nouveau) Les frais sont facultatifs. Laissés vides, ils valent zéro. Ils sont exprimés dans la même monnaie que les prix et couvrent tout ce que le trade a coûté (ouverture et clôture). Un trade enregistré avant cette révision a des frais à zéro.
- (nouveau) La quantité est la taille totale de la position, levier compris : le levier ne change donc pas la formule. Les coûts de financement et la liquidation d'une position à effet de levier ne sont pas calculés ; l'utilisateur peut les compter dans les frais.
- Un trade est gagnant si son résultat, frais déduits, est supérieur à zéro, perdant s'il est inférieur à zéro, neutre s'il est égal à zéro. Le résultat d'un trade est arrondi au centime, et c'est ce montant qui sert partout : un trade à +0,004 s'affiche `0,00`, compte comme neutre, et le total du bilan est la somme des résultats affichés dans la liste.
- Taux de réussite : trades gagnants ÷ nombre total de trades, en pourcentage arrondi à l'entier.
- Gain moyen : moyenne des résultats des trades gagnants. Perte moyenne : moyenne des résultats des trades perdants. Sans trade gagnant, le gain moyen s'affiche `—` ; sans trade perdant, la perte moyenne s'affiche `—` (jamais `0,00`, qui se lirait comme une perte nulle).
- (nouveau) Rapport gain/perte : gain moyen ÷ perte moyenne (en valeur absolue), arrondi à deux décimales, sans signe (`2,50`). S'il n'y a aucun trade gagnant ou aucun trade perdant, il s'affiche `—` : aucune division par zéro.
- Les résultats sont affichés avec deux décimales, précédés de `+` ou `−`, sans symbole de devise. Les montants sont additionnés tels quels : l'app suppose que tous les trades sont exprimés dans la même monnaie (USDT, USD ou EUR), et le dit à l'écran. Les frais sont déduits quand ils ont été saisis.
- Les calculs sont faits en décimal exact, pas en nombres flottants : 0,1 + 0,2 doit donner 0,30.

## Écrans

**`/app` — Mes trades**
- On y voit : le formulaire d'ajout, puis la liste des trades du plus récent au plus ancien (date de clôture, paire, « Long » ou « Short », résultat coloré, erreur s'il y en a une), et les liens « Bilan », « Abonnement », « Se déconnecter ».
- On peut : ajouter un trade, ouvrir un trade pour le modifier, supprimer un trade (avec confirmation).
- Vide : « Aucun trade pour l'instant. Notez le premier ci-dessus. »
- Chargement : « Chargement… » à la place de la liste.
- Les libellés des prix sont « Prix d'entrée » et « Prix de sortie », sans symbole de monnaie : l'utilisateur saisit dans son unité de compte habituelle.
- (révisé) Libellés et aides du formulaire :
  - « Paire », exemple affiché `BTC/EUR`, aide : « Paire cotée en euro, en dollar ou en stablecoin (par exemple BTC/EUR). Gardez la même monnaie pour tous vos trades. »
  - « Sens de la position », deux choix : « Achat puis revente (long) », choisi par défaut, et « Vente à découvert (short) ».
  - « Quantité », aide : « Nombre d'unités achetées ou vendues (taille totale de la position, levier compris). »
  - « Frais payés (facultatif) », aide : « Total des frais de ce trade, achat et revente additionnés, dans la même monnaie que les prix. Laissez vide si vous ne les connaissez pas. »
  - « Date de clôture » à la place de « Date ».
- Erreur : chaque champ invalide affiche son message sous le formulaire, la saisie est conservée ; limite du plan gratuit atteinte : message avec lien vers `/app/abonnement`.

**`/app/trades/<id>` — Modifier un trade**
- On y voit : le même formulaire, prérempli.
- On peut : enregistrer (retour à `/app`) ou annuler.
- Erreur : mêmes messages de validation ; trade inexistant ou appartenant à un autre : page « introuvable ».

**`/app/bilan` — Mon bilan**
- On y voit : nombre de trades, résultat total, taux de réussite, gain moyen, perte moyenne ; le rapport gain/perte, avec en dessous la phrase « Rapport gain/perte : gain moyen divisé par perte moyenne. » ; puis un tableau intitulé « Résultat de vos trades, par erreur notée » (nombre de trades, résultat cumulé), avec une ligne « Sans erreur notée » ; la mention « Montants supposés dans une même monnaie, frais déduits quand vous les avez saisis. ».
- Vide : « Notez au moins un trade pour voir votre bilan. », avec un lien vers `/app`.
- Chargement : « Chargement… ».

**`/app/abonnement`** — écran du socle. Seul le texte du plan gratuit change : « Jusqu'à 20 trades. Le plan Pro lève cette limite. »

**`/`** — page d'accueil publique. (révisé) Textes modifiés :
- Premier bénéfice : « Le gain ou la perte est calculé pour vous, frais déduits quand vous les saisissez. Les positions vendeuses sont prises en charge. » La vente à découvert n'est plus présentée comme un cas courant.
- Deuxième bénéfice : « …vous notez l'erreur commise, le bilan additionne le résultat des trades où vous l'avez notée. »
- Limite : « Il ne compte pas les coûts de financement ni la liquidation des positions à effet de levier, et ne fait pas votre déclaration fiscale. » à la place de « ni les frais ni l'effet de levier ».
- Nouvelle question : « Puis-je m'en servir pour mes impôts ? — Non. Journal Crypto ne calcule pas de plus-value imposable et ne remplace ni un outil de déclaration ni un professionnel. »

**`/cgu`** — (révisé) l'article « Ce que le service n'est pas » dit : « …calculés à partir des seules valeurs que vous saisissez (prix d'entrée, prix de sortie, quantité, frais), sans coût de financement ni liquidation des positions à effet de levier, et sans conversion entre devises. » Le texte des conditions change : la version des conditions (`TERMS_VERSION`) change aussi.

## Données

**Trade** (appartient à un utilisateur ; supprimé avec son compte)

| Champ | Type | Règles |
|---|---|---|
| paire | texte | obligatoire, 1 à 20 caractères, enregistrée en majuscules (ex. `BTC/USDT`) |
| sens | `achat` (position longue) ou `vente` (position courte, à découvert) | obligatoire ; valeurs enregistrées inchangées, seuls les libellés changent |
| prix d'entrée | décimal | obligatoire, strictement positif |
| prix de sortie | décimal | obligatoire, strictement positif |
| quantité | décimal | obligatoire, strictement positive |
| frais (nouveau) | décimal | facultatif, positif ou nul, zéro par défaut |
| date de clôture | date | obligatoire, pas dans le futur ; par défaut aujourd'hui. Le serveur ignore le fuseau de l'utilisateur : il accepte jusqu'au lendemain en temps universel. |
| raison | texte | facultative, 500 caractères au plus |
| erreur | une valeur parmi : aucune, pas de plan, sortie trop tardive, position trop grosse, émotion | par défaut : aucune |

Les décimaux acceptent la virgule ou le point, et jusqu'à 8 décimales (les petites cryptomonnaies ont des prix très bas).

Lecture et écriture : uniquement par le propriétaire du trade. Aucune donnée n'est publique. Le résultat n'est pas stocké : il est calculé à partir des champs.

## Critères d'acceptation

- CA-1 : Étant donné un utilisateur connecté sans trade, quand il ouvre `/app`, alors il voit « Aucun trade pour l'instant ».
- CA-2 : (révisé) Étant donné un utilisateur connecté, quand il note une position « Achat puis revente (long) » de 2 BTC/EUR entrée à 100 et sortie à 110, sans frais, alors le trade apparaît dans sa liste avec la mention « Long » et le résultat `+20,00` ; le choix « Achat puis revente (long) » est celui proposé par défaut.
- CA-3 : (révisé) Étant donné un utilisateur connecté, quand il note une position « Vente à découvert (short) » de 2 unités entrée à 100 et sortie à 110, alors le trade apparaît avec la mention « Short » et le résultat `−20,00`.
- CA-4 : Étant donné le formulaire d'ajout, quand il valide avec une paire vide, un prix à zéro ou une date future, alors un message d'erreur s'affiche pour le champ concerné, rien n'est ajouté à la liste et le reste de sa saisie est conservé.
- CA-5 : Étant donné un trade existant, quand il l'ouvre, change le prix de sortie et enregistre, alors la liste affiche le nouveau résultat.
- CA-6 : Étant donné un trade existant, quand il le supprime et confirme, alors il disparaît de la liste.
- CA-7 : Étant donné deux utilisateurs, quand le premier note un trade, alors le second ne le voit ni dans sa liste ni dans son bilan, et obtient « introuvable » s'il ouvre l'adresse de modification de ce trade.
- CA-8 : Étant donné deux utilisateurs, quand le second envoie directement au serveur une demande de modification ou de suppression du trade du premier, alors le trade du premier est inchangé.
- CA-9 : Étant donné un utilisateur sans trade, quand il ouvre `/app/bilan`, alors il voit « Notez au moins un trade pour voir votre bilan ».
- CA-10 : Étant donné trois trades de résultats +20, −10 et +30, quand il ouvre le bilan, alors il voit 3 trades, résultat total `+40,00`, taux de réussite `67 %`, gain moyen `+25,00`, perte moyenne `−10,00` et (révisé) rapport gain/perte `2,50` ; avec seulement des trades gagnants, la perte moyenne et le rapport affichent `—` ; avec seulement des trades perdants, le gain moyen et le rapport affichent `—`. La phrase « Rapport gain/perte : gain moyen divisé par perte moyenne. » est visible.
- CA-11 : Étant donné un trade à −10 noté « pas de plan », un trade à −5 noté « pas de plan » et un trade à +20 sans erreur, quand il ouvre le bilan, alors (révisé) le tableau s'intitule « Résultat de vos trades, par erreur notée », la ligne « Pas de plan » affiche 2 trades et `−15,00`, et la ligne « Sans erreur notée » affiche 1 trade et `+20,00`.
- CA-12 : Étant donné un utilisateur au plan gratuit avec 20 trades, quand il tente d'en ajouter un 21ᵉ, alors l'ajout est refusé avec un message mentionnant la limite de 20 trades et un lien vers l'abonnement, et la liste compte toujours 20 trades ; quand il supprime alors un trade puis en ajoute un nouveau, alors l'ajout est accepté et la liste compte 20 trades.
- CA-13 : Étant donné cet utilisateur, quand il passe au plan Pro (paiement simulé), alors il peut ajouter le 21ᵉ trade ; quand il résilie ensuite, alors ses 21 trades restent visibles et un nouvel ajout est refusé.
- CA-14 : Étant donné un visiteur non connecté, quand il ouvre `/app`, `/app/bilan` ou l'adresse d'un trade, alors il est renvoyé vers la page de connexion.

- CA-15 (nouveau) : Étant donné un utilisateur connecté, quand il note une position longue de 2 unités entrée à 100 et sortie à 101 avec 2,40 de frais, alors le trade apparaît avec le résultat `−0,40` et compte comme perdant dans le bilan (taux de réussite `0 %`, résultat total `−0,40`) ; quand il note le même trade en laissant les frais vides, alors le résultat est `+2,00` ; quand il saisit des frais négatifs ou qui ne sont pas un nombre, alors un message d'erreur s'affiche sous le champ « Frais payés », rien n'est ajouté et le reste de sa saisie est conservé.
- CA-16 (nouveau) : Étant donné un visiteur non connecté, quand il ouvre `/`, alors la page dit que le résultat est calculé « frais déduits quand vous les saisissez », ne contient plus « vrai résultat » ni « ce que chacune vous a coûté », annonce parmi ses limites qu'elle ne compte pas les coûts de financement des positions à effet de levier, et répond « Non » à la question « Puis-je m'en servir pour mes impôts ? » ; le formulaire de trade affiche les aides de « Paire », « Quantité » et « Frais payés », le libellé « Date de clôture » et l'exemple `BTC/EUR`.

Seize critères : un de plus que le plafond de l'usine. Les deux nouveaux portent les deux corrections jugées indispensables par l'expert ; les autres changements sont absorbés dans les critères existants.

## Dépendances

Aucun service ni paquet à ajouter au socle. Les décimaux exacts (CA-2, CA-3, CA-10, CA-11) sont assurés par le type `numeric` de Postgres, déjà fourni : les calculs se font en base.

## Variables d'environnement

Aucune nouvelle. Celles du socle : `APP_URL`, `AUTH_SECRET`, `DATABASE_URL`, `RESEND_API_KEY`, `MAIL_FROM`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` (le tarif à 5 € par mois créé dans Stripe), `TRUSTED_PROXIES`.

## Plus tard

Écartés de cette révision, avec la raison (décision du 8 décembre 2026) :
- Liste d'erreurs élargie (peur de rater le mouvement, revanche, sortie trop tôt, stop déplacé) : trop de catégories ralentiraient la saisie ; à enrichir après retours d'utilisateurs.
- Prix affiché « TTC » : dépend du régime de TVA de l'éditeur, à trancher avec un juriste.
- Champ « Stop prévu » et résultat en multiples du risque.

Déjà prévus :

- Import d'un fichier d'historique exporté d'une plateforme d'échange.
- Trades encore ouverts, frais, effet de levier.
- Plusieurs monnaies de compte avec conversion.
- Filtre du bilan par période ou par paire, courbe du résultat cumulé.
- Liste d'erreurs personnalisable.
- Rappel par e-mail quand rien n'a été noté depuis une semaine (lié à l'hypothèse à risque n° 1 du brief).
