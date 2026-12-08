Statut : validé

# Suivi Factures — spec

S'appuie sur le socle pour les comptes, les e-mails de compte, l'abonnement, les pages légales, l'export et la suppression du compte, et l'isolation par utilisateur. Seul ce qui est propre au produit est spécifié ici. La fonction d'exemple « projets » du socle est remplacée par les factures.

## Parcours

**Enregistrer une facture.** L'utilisateur connecté arrive sur `/app`. Il remplit le formulaire (client, numéro, montant, date d'émission, date d'échéance) et valide. La facture apparaît dans sa liste avec son statut. Il peut l'ouvrir pour la corriger, la supprimer, ou la marquer « encaissée » en indiquant la date de paiement.

**Voir où en est son argent.** En tête de `/app`, il lit le total en attente et le total en retard. Dessous, la liste de ses factures, qu'il filtre par statut. Chaque facture en retard affiche son nombre de jours de retard.

**Relancer.** Sur une facture en retard, il ouvre « Relancer ». Il choisit un ton (rappel courtois ou relance ferme), lit le texte, clique « Copier » et le colle dans sa propre messagerie. L'app n'envoie rien.

**Plan gratuit et abonnement.** À la 11ᵉ facture, l'ajout est refusé avec un message qui renvoie vers la page d'abonnement (celle du socle). Une fois abonné, il ajoute sans limite. S'il résilie, ses factures restent ; il ne peut plus en ajouter tant qu'il en a 10 ou plus. La limite compte les factures présentes dans son compte, quel que soit leur statut, encaissées comprises : supprimer une facture libère une place, l'encaisser n'en libère pas.

## Règles de statut et de calcul

- Le statut n'est jamais saisi, il est déduit :
  - **Encaissée** : la facture a une date de paiement.
  - **En retard** : pas de date de paiement, et la date d'échéance est strictement avant aujourd'hui.
  - **En attente** : pas de date de paiement, et l'échéance est aujourd'hui ou plus tard.
- Les trois statuts s'excluent : une facture en retard n'est pas comptée « en attente ».
- « Aujourd'hui » est le jour courant à Paris (fuseau `Europe/Paris`), pour tous les utilisateurs. Une facture qui échoit aujourd'hui n'est pas en retard.
- Jours de retard : nombre de jours entre l'échéance et aujourd'hui. Échéance hier : « 1 jour de retard ». Au pluriel : « 12 jours de retard ».
- Total en attente : somme des montants des factures en attente. Total en retard : somme des montants des factures en retard. Les factures encaissées n'entrent dans aucun des deux.
- Les montants sont en euros, calculés en décimal exact et affichés avec deux décimales, virgule décimale, espace entre les milliers et symbole après : `1 200,00 €`. L'espace est insécable ; les tests comparent sans tenir compte du type d'espace.
- Les dates s'affichent en toutes lettres dans le texte de relance (`26 novembre 2026`) et au format `26/11/2026` dans la liste.

## Texte de relance

Révision du 8 décembre 2026, après la relecture de l'expert facturation (`docs/expert.md`) : les deux modèles sont réécrits, l'objet est séparé du message, le nom du client n'y figure plus (on écrit au client lui-même, et ce nom est un libellé interne).

Le message dépend uniquement de la facture, du ton, du nom du compte et du jour courant. Aucune part d'aléatoire, aucun service extérieur. Entre crochets : les valeurs remplacées. `[jours]` vaut `1 jour` ou `N jours`. `[nom]` est le nom saisi à l'inscription. L'objet et le message sont deux textes distincts, copiés séparément ; « Objet : » n'en fait pas partie.

**Rappel courtois**

```
Objet : Facture [numéro] — [nom] — rappel d'échéance

Bonjour,

Sauf erreur de ma part, je n'ai pas encore reçu le règlement de la facture [numéro], d'un montant de [montant], arrivée à échéance le [échéance]. Vous la trouverez en pièce jointe.

Il s'agit sans doute d'un simple oubli : pourriez-vous m'indiquer la date à laquelle le paiement est prévu ?

Si votre règlement a été émis entre-temps, merci de ne pas tenir compte de ce message.

Bien cordialement,
[nom]
```

**Relance ferme**

```
Objet : Facture [numéro] — [nom] — impayée, échue le [échéance]

Bonjour,

La facture [numéro], d'un montant de [montant], était payable le [échéance]. À ce jour, elle reste impayée, avec [jours] de retard. Vous la trouverez de nouveau en pièce jointe.

Je vous remercie de procéder à son règlement sous huit jours. Si un élément bloque le paiement (facture non reçue, référence manquante, désaccord sur la prestation), merci de me l'indiquer par retour afin que nous le réglions sans attendre.

Cordialement,
[nom]
```

Le texte ne mentionne ni pénalités, ni indemnité, ni mise en demeure. L'écran le rappelle : « Ce texte est un modèle de courrier. Ce n'est pas une mise en demeure formelle et il ne remplace pas un conseil juridique. »

## Écrans

**`/app` — Mes factures**
- On y voit : les deux totaux (« En attente », « En retard ») ; le formulaire d'ajout ; les filtres « Toutes », « En attente », « En retard », « Encaissées » ; la liste (client, numéro, montant, échéance, statut, jours de retard s'il y en a) ; les liens « Abonnement », « Mon compte », « Se déconnecter ».
- Ordre de la liste : d'abord les factures non encaissées, de l'échéance la plus ancienne à la plus lointaine (les plus en retard en tête), puis les encaissées, du paiement le plus récent au plus ancien.
- Le filtre est porté par l'adresse (`/app?statut=retard`, `attente`, `encaissee`) : la page filtrée peut être rechargée ou mise en favori. Une valeur inconnue affiche toutes les factures. Les totaux ne dépendent pas du filtre.
- On peut : ajouter une facture ; ouvrir une facture pour la modifier ; la supprimer (avec confirmation) ; la marquer encaissée (date de paiement, par défaut aujourd'hui) ; ouvrir « Relancer » sur une facture en retard.
- Vide : « Aucune facture pour l'instant. Enregistrez la première ci-dessus. » Filtre sans résultat : « Aucune facture dans ce statut. »
- Chargement : « Chargement… » à la place de la liste.
- Erreur : le message s'affiche sous le formulaire, le champ fautif est marqué (contour d'alerte et `aria-invalid`, comme dans le socle), la saisie est conservée ; limite du plan gratuit atteinte : message avec lien vers `/app/abonnement`.

**`/app/factures/<id>` — Modifier une facture**
- On y voit : le même formulaire, prérempli, avec en plus la date de paiement (vide si non encaissée).
- On peut : enregistrer (retour à `/app`), annuler, vider la date de paiement pour annuler un encaissement saisi par erreur.
- Erreur : mêmes messages de validation ; facture inexistante ou appartenant à un autre : page « introuvable ».

**`/app/factures/<id>/relance` — Relancer**
- On y voit : le rappel de la facture (client, numéro, montant, jours de retard) ; le choix du ton, « Rappel courtois » sélectionné par défaut ; sous le choix, quand le retard est inférieur à 8 jours, « Moins de 8 jours de retard : le rappel courtois suffit en général. » ; l'objet et le message dans deux zones non modifiables, chacune avec son bouton (« Copier l'objet », « Copier le message ») ; « Pensez à joindre la facture. » ; la mention « Ce texte est un modèle de courrier. Ce n'est pas une mise en demeure formelle et il ne remplace pas un conseil juridique. »
- On peut : changer de ton (le texte change aussitôt), copier l'objet, copier le message (le bouton cliqué affiche « Copié » un instant), revenir à `/app`.
- Erreur : facture qui n'est pas en retard : « Cette facture n'est pas en retard : rien à relancer. », sans texte ni bouton de copie ; facture inexistante ou appartenant à un autre : page « introuvable ».

**`/app/abonnement`** — écran du socle. Seul le texte du plan gratuit change : « Jusqu'à 10 factures. Le plan Pro lève cette limite. »

**`/`** — page d'accueil publique, voir CA-15.

## Données

**Facture** (appartient à un utilisateur ; supprimée avec son compte ; incluse dans l'export de ses données)

| Champ | Type | Règles |
|---|---|---|
| client | texte | obligatoire, 1 à 80 caractères |
| numéro | texte | obligatoire, 1 à 40 caractères, repris tel quel (ex. `F-2026-014`) |
| montant | décimal | libellé du champ : « Montant à payer (TTC, ou net si vous êtes en franchise de TVA), en € » ; obligatoire, strictement positif, 2 décimales au plus, 9 999 999,99 au plus ; virgule ou point acceptés |
| date d'émission | date | obligatoire, pas dans le futur ; par défaut aujourd'hui |
| date d'échéance | date | obligatoire, égale ou postérieure à la date d'émission ; peut être dans le futur |
| date de paiement | date | facultative ; pas dans le futur. Elle peut précéder la date d'émission (paiement à la commande, facture émise après) |

Lecture et écriture : uniquement par le propriétaire de la facture. Aucune donnée n'est publique. Le statut, les jours de retard et le texte de relance ne sont pas stockés : ils sont calculés.

Le nom du client est une donnée de tiers saisie par l'utilisateur : elle est déclarée dans le registre des données du socle et mentionnée dans la politique de confidentialité.

## Critères d'acceptation

- CA-1 : Étant donné un utilisateur connecté sans facture, quand il ouvre `/app`, alors il voit « Aucune facture pour l'instant », un total en attente de `0,00 €` et un total en retard de `0,00 €`.
- CA-2 : Étant donné un utilisateur connecté, quand il enregistre une facture `F-2026-014` pour « Atelier Nord » de 1 200 € émise aujourd'hui et échéant dans 30 jours, alors elle apparaît dans sa liste avec le statut « En attente » et le total en attente affiche `1 200,00 €`.
- CA-3 : Étant donné un utilisateur connecté, quand il enregistre une facture de 450,50 € émise il y a 42 jours et échue il y a 12 jours, alors elle apparaît avec le statut « En retard » et « 12 jours de retard », et le total en retard affiche `450,50 €` ; une facture échéant aujourd'hui apparaît « En attente ».
- CA-4 : Étant donné le formulaire d'ajout, quand il valide avec un client vide, un montant à zéro ou une échéance antérieure à la date d'émission, alors un message d'erreur s'affiche, le champ concerné est marqué, rien n'est ajouté à la liste et le reste de sa saisie est conservé.
- CA-5 : Étant donné une facture en retard, quand il la marque encaissée à la date d'aujourd'hui, alors elle affiche le statut « Encaissée », n'affiche plus de jours de retard et son montant sort du total en retard ; quand il indique une date de paiement dans le futur, alors un message d'erreur s'affiche et la facture reste « En retard » ; une date de paiement antérieure à la date d'émission est acceptée.
- CA-6 : Étant donné une facture en attente, quand il l'ouvre, remplace l'échéance par une date passée de 3 jours et enregistre, alors la liste l'affiche « En retard » avec « 3 jours de retard » ; quand il la supprime et confirme, alors elle disparaît de la liste et des totaux.
- CA-7 : Étant donné une facture en attente, une en retard et une encaissée, quand il choisit le filtre « En retard », alors seule la facture en retard est listée et l'adresse contient `statut=retard` ; quand il choisit « Encaissées », seule la facture encaissée est listée ; quand il choisit « Toutes », les trois sont listées, la facture en retard en tête.
- CA-8 : Étant donné deux factures en attente de 1 000 € et 250,25 €, deux en retard de 300 € et 99,99 €, et une encaissée de 5 000 €, quand il ouvre `/app`, alors le total en attente affiche `1 250,25 €` et le total en retard `399,99 €`, quel que soit le filtre choisi.
- CA-9 : Étant donné un utilisateur nommé « Camille Roux » et une facture `F-2026-014` pour « Atelier Nord » de 1 200 € échue il y a 12 jours, quand il ouvre « Relancer », alors le ton « Rappel courtois » est sélectionné l'objet et le message affichés sont exactement le modèle courtois de cette spec avec ces valeurs (numéro, `1 200,00 €`, échéance en toutes lettres, « Camille Roux » dans l'objet et en signature), sans le nom du client, et l'écran affiche « Pensez à joindre la facture. » ; quand il recharge la page, le texte est identique.
- CA-10 : Étant donné cette même facture, quand il choisit « Relance ferme », alors l'objet et le message affichés sont exactement le modèle ferme, avec « avec 12 jours de retard » dans le message ; pour une facture échue hier, le message dit « avec 1 jour de retard » et l'écran affiche « Moins de 8 jours de retard : le rappel courtois suffit en général. » ; quand il clique « Copier le message », alors le bouton affiche « Copié » et seul le message est copié ; « Copier l'objet » copie seulement l'objet.
- CA-11 : Étant donné une facture en attente ou encaissée, quand il regarde la liste, alors elle ne propose pas « Relancer » ; quand il ouvre directement l'adresse de relance de cette facture, alors il voit « Cette facture n'est pas en retard : rien à relancer. », sans texte de relance ni bouton de copie.
- CA-12 : Étant donné deux utilisateurs, quand le premier enregistre une facture, alors le second ne la voit ni dans sa liste ni dans ses totaux, et obtient « introuvable » s'il ouvre son adresse de modification ou de relance ; un visiteur non connecté qui ouvre `/app` ou l'une de ces adresses est renvoyé vers la page de connexion.
- CA-13 : Étant donné deux utilisateurs, quand le second envoie directement au serveur une demande de modification, d'encaissement ou de suppression de la facture du premier, alors la facture du premier est inchangée.
- CA-14 : Étant donné un utilisateur au plan gratuit avec 10 factures dont une encaissée, quand il tente d'en ajouter une 11ᵉ, alors l'ajout est refusé avec un message mentionnant la limite de 10 factures et un lien vers l'abonnement ; quand il supprime une facture puis en ajoute une, alors l'ajout est accepté ; quand il passe au plan Pro (paiement simulé), alors il ajoute une 11ᵉ facture ; quand il résilie ensuite, alors ses 11 factures restent visibles et un nouvel ajout est refusé.
- CA-15 : Étant donné un visiteur non connecté, quand il ouvre `/`, alors il voit le nom « Suivi Factures », la promesse « Voyez en un coup d'œil qui vous doit de l'argent, et relancez en un copier-coller. », les trois fonctions du brief, les limites dites clairement (l'app n'émet pas de facture, n'envoie pas la relance, ne se connecte pas à la banque ; le texte de relance « n'est pas une mise en demeure formelle et ne remplace pas un conseil juridique »), la réponse « Aucun autre utilisateur. » à la question « Qui voit mes factures et le nom de mes clients ? », les deux plans avec leur prix (gratuit jusqu'à 10 factures ; Pro à 4 € par mois, factures illimitées) et un bouton d'inscription qui mène à la création de compte.

## Dépendances

Aucun service ni paquet à ajouter au socle.
- Décimaux exacts (CA-2, CA-3, CA-8) : type `numeric` de Postgres, déjà fourni.
- Jour courant à Paris et dates en toutes lettres (CA-3, CA-9, CA-10) : fonctions de date et de langue intégrées à la plateforme, sans paquet.
- Copie dans le presse-papiers (CA-10) : fonction du navigateur.

## Variables d'environnement

Aucune nouvelle. Celles du socle : `APP_URL`, `AUTH_SECRET`, `DATABASE_URL`, `RESEND_API_KEY`, `MAIL_FROM`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` (le tarif à 4 € par mois à créer dans Stripe), `TRUSTED_PROXIES`.

## Plus tard

- Fuseau horaire propre à chaque utilisateur (la première version compte les jours à l'heure de Paris).
- Texte de relance modifiable avant copie, troisième ton, formule d'appel avec le nom d'un contact.
- Fiche client réutilisable (nom, contact) au lieu d'un texte libre par facture.
- Historique des relances faites sur une facture.
- Paiements partiels, acomptes, TVA, autres devises.
- Rappel par e-mail quand une facture passe en retard.
- Import d'un tableur de factures existant.
