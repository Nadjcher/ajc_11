<!-- Relecture métier par un agent expert facturation, 8 décembre 2026. Rapport enregistré tel quel. Les points de droit sont à faire confirmer par un juriste. -->
# Expert facturation et recouvrement pour indépendants — suivi-factures — mode app — 2026-12-08
Avis : À REPRENDRE (avis attribué après coup : ce passage précède le format de rapport de l'agent `expert`)

## Relecture métier de « Suivi Factures »

Lecture seule : aucun fichier modifié, rien exécuté. Fichiers lus dans `/home/user/ajc_11/apps/suivi-factures` : `docs/brief.md`, `docs/spec.md`, `src/features/invoices/{reminder,status,input}.ts`, `src/app/page.tsx`, `src/app/cgu/page.tsx`, `src/app/confidentialite/page.tsx`, `src/legal/config.ts`.

## 1. Verdict d'expert

Un freelance réel s'en servirait quelques semaines, puis l'abandonnerait : la règle de statut est juste, mais l'outil lui demande de ressaisir ce qu'Indy ou Abby font gratuitement en émettant la facture. La cible « sans logiciel de facturation » disparaît en droit le 1er septembre 2027 pour le B2B français, quand toute entreprise, micro en franchise de TVA comprise, devra émettre via une plateforme agréée qui porte déjà le statut « encaissée ». Ce qui reste défendable est la relance bien écrite, et elle n'est pas encore au niveau : la « ferme » n'a ni délai ni question sur le blocage, et la ligne « Objet : » se colle dans le corps du mail.

## 2. Erreurs métier

**2.1 Montant ambigu HT/TTC** (`docs/spec.md` table Données, libellé du formulaire, `reminder.ts`)
- Le champ s'appelle « montant » et l'outil dit ne pas gérer la TVA. Un freelance assujetti qui saisit son HT relancera pour un montant inférieur à ce qui est dû, et ses totaux seront faux.
- Libellé proposé : « Montant à payer (TTC, ou net si vous êtes en franchise de TVA) ».
- Dans les relances : « d'un montant de [montant] TTC » si vous ajoutez l'information, sinon gardez « d'un montant de [montant] » avec le libellé corrigé.

**2.2 « Pas un acte juridique »** (`spec.md`, `page.tsx` tableau `limits`, `cgu/page.tsx` art. 1 bis)
- Une relance écrite qui réclame le paiement peut produire des effets : c'est une preuve, et elle peut valoir « interpellation suffisante » au sens de l'article 1344 du code civil (cité de mémoire, non relu sur Légifrance).
- Promettre l'absence d'effet juridique est donc inexact et joue contre l'utilisateur.
- Écran et page d'accueil : « Ce texte est un modèle de courrier. Ce n'est pas une mise en demeure formelle et il ne remplace pas un conseil juridique. »
- CGU 1 bis : remplacer « ils ne valent ni mise en demeure ni acte juridique, et ne remplacent pas » par « ils ne constituent pas une mise en demeure formelle et ne remplacent pas ».

**2.3 FAQ « Qui voit mes factures ? Vous seul. »** (`page.tsx`)
- C'est faux à la lettre : l'éditeur et ses hébergeurs y ont techniquement accès.
- Correction : « Aucun autre utilisateur. Rien n'est public ni partagé ; les données sont hébergées chez nos prestataires techniques, listés dans la politique de confidentialité, et vous pouvez les exporter ou les supprimer depuis votre compte. »

**2.4 Prix sans HT/TTC** (`src/legal/config.ts`, `price: "4 € par mois"`, repris en page d'accueil et en CGU art. 3)
- La clientèle est professionnelle : le prix doit dire HT, TTC ou « TVA non applicable, art. 293 B du CGI ». À 4 € TTC, l'éditeur assujetti touche 3,33 € HT avant frais Stripe.
- Correction : « 4 € HT par mois (4,80 € TTC) » ou « 4 € par mois, TVA non applicable (art. 293 B du CGI) ».

**2.5 CGU calquées sur le droit de la consommation** (`cgu/page.tsx` art. 5 et 8)
- Rétractation de 14 jours et médiateur de la consommation visent les consommateurs. Un freelance qui s'abonne pour son activité n'en est pas un.
- Ce n'est pas illégal, mais c'est un engagement volontaire à assumer ou à retirer, par exemple avec « Le service est réservé aux professionnels ». À trancher par le juriste déjà prévu dans les `[À COMPLÉTER]`.
- L'éditeur facture des professionnels français : il sera lui-même soumis à l'émission électronique au plus tard le 1er septembre 2027, et les reçus Stripe seuls n'y suffiront pas.

**2.6 Confidentialité : rôle de l'éditeur sur les noms de clients** (`confidentialite/page.tsx`)
- Le texte place l'éditeur comme responsable de traitement de tout.
- Pour les noms de clients personnes physiques, l'utilisateur est responsable et l'éditeur sous-traitant (art. 28 RGPD, de mémoire), ce qui appelle une clause de sous-traitance dans les CGU.
- La mention « donnée de tiers » est correcte mais incomplète. À faire valider par le juriste.

**2.7 Date de paiement antérieure à l'émission refusée** (`input.ts`, `checkPaidOn`)
- C'est faux en pratique : paiement à la commande ou sur devis, puis facture émise après (facture acquittée).
- Correction : supprimer ce contrôle et ne garder que « pas dans le futur ».

**2.8 Règle « en retard » dès le lendemain de l'échéance** (`status.ts`)
- Juste : les pénalités courent à partir du lendemain de la date de règlement, sans rappel (fiche Service-Public F23211, vérifiée le 7 août 2026, renvoyant à L441-10).
- Deux réserves de pratique :
  - Échéance un samedi, un dimanche ou un jour férié : un virement émis le jour dit arrive le jour ouvré suivant. Afficher « en retard de 1 jour » un dimanche pousse à une relance ridicule.
  - La relance ferme est proposée dès J+1, avec l'objet « en retard de 1 jour ». Aucun professionnel n'envoie cela.
- Correction sans changer la règle : sous 8 jours de retard, afficher sous le choix du ton « Moins de 8 jours de retard : le rappel courtois suffit en général. »

**2.9 Calcul des jours** (`status.ts`, `daysLate`)
- Juste : jours calendaires, c'est la convention.

**2.10 « Aujourd'hui » dans le texte ferme** (`reminder.ts`)
- Copié le soir et envoyé le lendemain, le décompte est faux d'un jour. Écrire « à ce jour » et sortir le nombre de jours de l'objet (voir §3).

**2.11 Libellés des totaux**
- « En attente » exclut le retard. C'est cohérent, mais la promesse « qui vous doit de l'argent » appelle le total dû, soit la somme des deux, qui n'est affiché nulle part.
- Ajouter une ligne « Reste à encaisser » et renommer « En attente » en « Non échues ».

**2.12 Étape 3 de la page d'accueil** (« Le jour où elle passe en retard, vous copiez… »)
- Acceptable. « Dès qu'elle passe en retard » évite de promettre une alerte que l'app n'envoie pas.

## 3. Qualité des deux relances

**Rappel courtois : envoyable, mais trop amorti.**
- Trois atténuations s'empilent : « sauf erreur de ma part », « peut-être un simple oubli ou un règlement en cours », « ne tenez pas compte ».
- « petit rappel » en objet est infantilisant.
- « adressée à [client] » est maladroit quand on écrit au client lui-même, et expose un libellé interne (« Dupont – refonte site »).
- La question « où en est son paiement ? » n'obtient pas de date.

**Relance ferme : sèche, pas ferme.**
- Aucun délai et aucune question sur la cause du blocage. En pratique, un retard chez un client structuré vient d'une facture non reçue, d'un bon de commande manquant ou d'une validation interne.
- « par virement » impose un moyen de paiement qui peut contredire la facture.
- « Je vous demande de » passe mal sans échéance derrière.
- Il n'y a pas de risque juridique à l'envoyer.

**Ce qu'un expert met toujours et qui manque**
1. La copie de la facture en pièce jointe : c'est la première réponse de toute comptabilité fournisseurs.
2. Le nom de l'émetteur dans l'objet, parce que le service comptable trie par fournisseur.
3. Une date ou un délai demandé.
4. La date d'émission de la facture. Elle est en base mais absente du type `Source` de `reminder.ts` ; à ajouter en V1.1 sous la forme « la facture [numéro] du [émission] ».

**Défaut d'usage**
- « Objet : … » est dans le bloc copié et finit dans le corps du mail. Il faut deux boutons, « Copier l'objet » et « Copier le message ».
- Ajouter sous le texte : « Pensez à joindre la facture. »

**Réécritures** (mêmes données, déterministes ; « huit jours » est fixe)

Rappel courtois :
```
Objet : Facture [numéro] — [nom] — rappel d'échéance

Bonjour,

Sauf erreur de ma part, je n'ai pas encore reçu le règlement de la facture [numéro], d'un montant de [montant], arrivée à échéance le [échéance]. Vous la trouverez en pièce jointe.

Il s'agit sans doute d'un simple oubli : pourriez-vous m'indiquer la date à laquelle le paiement est prévu ?

Si votre règlement a été émis entre-temps, merci de ne pas tenir compte de ce message.

Bien cordialement,
[nom]
```

Relance ferme :
```
Objet : Facture [numéro] — [nom] — impayée, échue le [échéance]

Bonjour,

La facture [numéro], d'un montant de [montant], était payable le [échéance]. À ce jour, elle reste impayée, avec [jours] de retard. Vous la trouverez de nouveau en pièce jointe.

Je vous remercie de procéder à son règlement sous huit jours. Si un élément bloque le paiement (facture non reçue, référence manquante, désaccord sur la prestation), merci de me l'indiquer par retour afin que nous le réglions sans attendre.

Cordialement,
[nom]
```

- `[client]` disparaît des deux textes. Si vous tenez à le garder, mettez-le seulement dans le rappel affiché à l'écran.
- Pas de mention des pénalités ni des 40 € : l'app ne sait pas si le client est un professionnel, et l'indemnité ne peut être réclamée qu'à un professionnel (Service-Public F31808). La mention serait fausse face à un particulier.

## 4. Ce qu'un expert trouverait manquant

**Indispensable avant de montrer à un client**
- Libellé du montant (2.1).
- Objet et corps copiables séparément, et rappel de la pièce jointe.
- Relance ferme réécrite avec délai et question sur le blocage.
- Avertissement corrigé (2.2), FAQ « Vous seul » (2.3), prix HT/TTC (2.4).
- Suppression du contrôle paiement ≥ émission (2.7).
- Indication « moins de 8 jours : rappel courtois » (2.8).

**Utile en V1.1**
- Date d'émission dans la relance.
- Date de la dernière relance par facture : sans elle, on ne sait pas quel ton choisir. C'est déjà dans « Plus tard » de la spec et c'est le premier item à remonter.
- « Payée avec N jours de retard » sur les encaissées et délai moyen par client. C'est la seule information que le tableur ne donne pas facilement.
- Case « client professionnel » ouvrant un troisième texte qui rappelle, sans calcul, que pénalités et indemnité de 40 € sont dues de plein droit (L441-10, D441-5).
- Avertissement non bloquant si l'échéance dépasse 60 jours après l'émission, le plafond légal entre professionnels.
- Import CSV, sans lequel personne ne migre son tableur.
- Total « Reste à encaisser ».

**Hors sujet**
- Calcul des pénalités, mise en demeure, injonction de payer, envoi d'e-mails, connexion bancaire, émission de factures, TVA détaillée, acomptes, fuseaux horaires.

## 5. Marché et prix

**Le prix de 4 € par mois n'est pas réaliste comme abonnement.** Ce n'est pas trop cher, c'est que la référence du marché est 0 € :
- Indy « Essentiel » à 0 € : devis et factures illimités, facturation électronique, compte pro, suivi automatique des paiements. Les relances automatiques sont dans l'offre Plus, à 9 ou 12 € HT par mois selon la formule (page tarifs Indy, lue partiellement et incohérente par endroits).
- Abby « Basique » à 0 € : devis et factures illimités, facturation électronique incluse. Start à 9 € HT, relances automatiques à partir de Plus à 15 € HT (abby.fr/tarifs).
- Tiime à partir de 9,99 € HT et Freebe autour de 15 € : chiffres de comparateurs, non vérifiés sur les sites officiels.
- Les concurrents offrent donc le suivi et font payer l'automatisation de la relance, à 9–15 €. Suivi Factures fait payer le suivi et n'automatise rien.

**Le plafond de 10 factures est contournable.**
- Supprimer une facture libère une place, et une facture encaissée n'a plus aucune valeur dans l'outil (ni historique, ni export).
- À 2–5 factures par mois, l'utilisateur supprime les payées et reste gratuit indéfiniment. À 15 par mois, il bute en trois semaines, avant d'avoir vu une seule relance aboutir.
- Mieux : un plafond cumulatif (10 factures créées), ou un gratuit limité à 3 factures non encaissées simultanées.

**Le vrai concurrent** aujourd'hui est le tableur, plus le niveau gratuit d'Indy ou d'Abby. Demain, ce sera la plateforme agréée elle-même.

**Réforme de la facturation électronique**
- Réception obligatoire pour toutes les entreprises depuis le 1er septembre 2026.
- Émission obligatoire au 1er septembre 2026 pour les grandes entreprises et ETI, au 1er septembre 2027 pour PME et micro-entreprises (Service-Public F31808, vérifiée le 11 août 2026).
- Les micro-entrepreneurs en franchise de TVA sont inclus selon les éditeurs consultés ; je ne l'ai pas lu sur une page officielle.
- Quatre statuts sont obligatoires sur la plateforme (déposée, rejetée, refusée, encaissée), d'après Fiducial, Propulse by CA et Engie citant les spécifications DGFiP, que je n'ai pas lues directement.
- Conséquence : à partir de septembre 2027, la facture Word ou Google Docs envoyée à une entreprise française n'est plus conforme, et tout freelance B2B aura un outil qui connaît ses factures et leur encaissement.
- Il reste trois niches : ceux qui facturent des particuliers, ceux qui facturent l'étranger, et ceux dont la plateforme gratuite relance mal. La première sort du cadre « entre professionnels », donc le ton des relances serait à revoir.
- L'hypothèse à risque n° 1 du brief est donc datée : elle tient encore environ neuf mois.

**Seule position tenable :** un complément de relance (textes de qualité, historique, délai moyen par client) alimenté par import depuis la plateforme agréée, pas un registre saisi à la main. Tel quel, mieux vaut un paiement unique ou du gratuit qu'un abonnement.

## 6. Points que je n'ai pas pu vérifier

- Le texte même de l'article L441-10 du code de commerce : Légifrance a renvoyé une erreur 404 et la fiche DGCCRF une 403. Je m'appuie sur la fiche Service-Public F23211, qui cite l'article.
- L'article 1344 du code civil (interpellation suffisante) et l'article 28 RGPD : cités de mémoire.
- Le traitement d'une échéance tombant un jour non ouvré, et la date à laquelle un virement vaut paiement : pas de source consultée. Ma recommandation 2.8 est de pratique, pas de droit.
- L'absence de nouveau report de la réforme à la date du 8 décembre 2026 : les sources disent le calendrier maintenu, mais aucune n'est datée de novembre ou décembre 2026, et la page impots.gouv.fr consultée ne détaille pas le calendrier par taille.
- Les prix de Tiime, Freebe et Henrri, et les offres de facturation de Shine et Qonto, non consultées.
- Le suivi des paiements dans le plan gratuit d'Abby : la page tarifs ne le précise pas.
- La qualification exacte des abonnés (professionnels ou non) au regard du code de la consommation : avis de juriste nécessaire.

## Sources

- [Service-Public Entreprendre F23211 — délais de paiement, pénalités, indemnité de 40 €](https://entreprendre.service-public.gouv.fr/vosdroits/F23211)
- [Service-Public Entreprendre F31808 — mentions obligatoires, calendrier d'émission](https://entreprendre.service-public.gouv.fr/vosdroits/F31808)
- [impots.gouv.fr — facturation électronique et plateformes agréées](https://www.impots.gouv.fr/facturation-electronique-et-plateformes-agreees)
- [Abby — tarifs](https://abby.fr/tarifs)
- [Indy — tarifs](https://www.indy.fr/tarifs/)
- [Fiducial — cycle de vie de la facture électronique](https://www.fiducial.fr/facturation-electronique/glossaire/cycle-de-vie-facture-electronique)
- [Propulse by CA — schéma et statuts](https://propulsebyca.fr/comptabilite/facture/electronique/schema)
- [Engie — cycle de vie de la facture](https://www.engie.com/app/uploads/2026/06/Reforme-eInvoicing-Cycle-de-vie-de-la-facture.pdf)
- [Econostrum — réforme non reportée](https://econostrum.info/facturation-electronique-eforme-pas-reportee/)
- [Sage — échéances 2027 pour les TPE](https://www.sage.com/fr-fr/blog/facturation-electronique-apres-reception-emission-e-reporting/)

---

# Expert facturation et recouvrement amiable pour indépendants — suivi-factures — mode app (second passage) — 8 décembre 2026
Avis : À ABANDONNER OU REPOSITIONNER

Cet avis porte sur le positionnement, pas sur la reprise : les sept corrections appliquées sont justes et il ne reste aucune erreur métier « indispensable » dans ce que l'app dit et calcule. Lecture seule, aucun fichier modifié, rien exécuté.

## Verdict
Un freelance peut désormais envoyer les deux relances telles quelles, et la règle de statut, les libellés et les avertissements sont exacts. Il ne paiera pas pour autant 4 € par mois : Henrri offre gratuitement le suivi des paiements et la relance manuelle en plus de l'émission conforme, et Indy offre le suivi automatique des paiements. Le client du brief (« sans logiciel de facturation », facture Word ou Google Docs) cesse d'exister en B2B français au 1er septembre 2027, calendrier toujours en vigueur au 4 décembre 2026 après le rejet des assouplissements au Sénat le 28 novembre.

## Erreurs métier

### Corrections appliquées, relues dans le code

Toutes sont justes :

- **Libellé du montant (2.1)** : « Montant à payer (TTC, ou net si vous êtes en franchise de TVA), en € » (`InvoiceForm.tsx`).
- **Relances (§3, 2.10)** : `reminder.ts` reprend les deux modèles au mot près, objet et corps séparés, sans nom de client, sans pénalités ni indemnité de 40 €.
- **Copie séparée et pièce jointe** : deux boutons, « Pensez à joindre la facture. » sous le message (`Reminder.tsx`).
- **Avertissement (2.2)** : texte identique sur l'écran de relance, l'accueil et les CGU 1 bis.
- **FAQ (2.3)** : « Aucun autre utilisateur… » (`page.tsx`).
- **Paiement avant émission (2.7)** : seul « pas dans le futur » subsiste (`input.ts`, `checkPaidOn`).
- **Conseil sous 8 jours (2.8)** : affiché sous le choix du ton (`SHORT_DELAY_DAYS = 8`).

### Ce qui reste ou que la reprise a fait apparaître

Aucun point n'est indispensable.

1. **[utile] La politique de confidentialité contredit la FAQ corrigée** — `src/app/confidentialite/page.tsx`.
   - Elle dit encore « Elles ne sont visibles que de vous » et, pour le nom des clients, « n'est communiqué à personne », alors que la même page liste hébergeur et base de données. C'est l'erreur 2.3, restée dans le texte légal.
   - Correction 1 : « Aucun autre utilisateur n'y a accès. »
   - Correction 2 : « il n'est communiqué à aucun tiers autre que les prestataires techniques listés ci-dessous ».
   - À inclure dans la relecture du juriste (2.6).

2. **[utile] L'étape 1 de l'accueil va devenir un conseil non conforme** — `src/app/page.tsx`, `steps[0]` et la FAQ « J'ai déjà un logiciel de facturation ».
   - « Vous émettez votre facture comme d'habitude, avec votre outil ou votre modèle » est exact aujourd'hui pour une micro-entreprise ou une PME.
   - Ce sera faux pour toute facture à une entreprise française à compter du 1er septembre 2027 (émission obligatoire par plateforme agréée ; LegalVision, 24 novembre 2026 ; Pennylane, mis à jour le 9 novembre 2026).
   - Tant que le produit garde cette cible, ajouter aux limites : « Il ne remplace pas la plateforme agréée par laquelle vos factures aux entreprises françaises devront être émises à partir du 1er septembre 2027. »

3. **[détail] Le nombre de jours du texte ferme reste daté du jour de la copie** — `reminder.ts`.
   - « À ce jour » ne corrige pas le chiffre : copié le soir et envoyé le lendemain, « 12 jours » est faux d'un jour. Ma réécriture du premier passage avait gardé ce défaut.
   - Correction : « La facture [numéro], d'un montant de [montant], était payable le [échéance]. À ce jour, elle reste impayée. Vous la trouverez de nouveau en pièce jointe. » Le retard se déduit de l'échéance, déjà citée deux fois.

4. **[détail] Date de paiement sans garde-fou de vraisemblance** — `input.ts`.
   - La suppression du contrôle est juste. Il ne reste que « pas dans le futur » et « pas avant 2000 » : une faute d'année (2025 pour 2026) passe sans bruit et fausserait le futur « payée avec N jours de retard ».
   - Correction non bloquante, à faire avec ce point V1.1 : si le paiement précède l'émission, afficher « Paiement antérieur à l'émission de la facture : vérifiez la date s'il ne s'agit pas d'un paiement à la commande. »

5. **[détail] Le nom en objet et en signature est celui du compte.**
   - Un freelance inscrit sous son seul prénom ou un pseudonyme signera ainsi, alors que la comptabilité fournisseurs cherche le nom porté sur la facture.
   - Correction : sous le champ nom à l'inscription, « Tel qu'il figure sur vos factures : il signe vos relances. »

6. **[détail] `docs/qa.md` décrit l'état d'avant reprise** (« pas un acte juridique », refus du paiement avant émission, « en retard de 12 jours » dans l'objet). À régénérer ; un passage QA est en cours.

### Points reportés : je maintiens ou non

- **2.4 Prix HT / TTC / franchise** : maintenu. Indispensable avant d'encaisser le premier abonnement, pas avant une démonstration gratuite.
- **2.5 CGU consommateur** : maintenu, au juriste.
- **2.6 Sous-traitance RGPD** : maintenu, au juriste, avec le point 1 ci-dessus.
- **2.11 « Reste à encaisser »** : maintenu comme utile. C'est le chiffre que promet le titre « qui vous doit de l'argent ».
- **2.12 « Dès qu'elle passe en retard »** : maintenu, détail.
- **Points V1.1** : maintenus comme utiles, mais à ne pas construire avant d'avoir tranché le positionnement.
- **Positionnement** : maintenu et durci, voir « Marché et prix ».

## Ce que le produit fait produire à l'utilisateur

Exemple du QA (Camille Roux, F-2026-014, 1 200 €, échue le 26 novembre 2026).

**Rappel courtois** : envoyable tel quel. L'objet « Facture F-2026-014 — Camille Roux — rappel d'échéance » se trie par fournisseur, une seule atténuation subsiste et la question obtient une date.

**Relance ferme** : envoyable tel quel. Elle donne un délai (« sous huit jours »), pose la question sur le blocage et n'impose pas de moyen de paiement.
- « De nouveau en pièce jointe » reste exact si c'est le premier message, la facture ayant déjà été transmise.
- Aucun risque face à un client particulier : ni pénalités ni indemnité de 40 €, laquelle ne vise que les professionnels (Service-Public F31808).
- Seule retouche : le point 3.

**Absence du nom du client** : sans inconvénient. Le rappel affiché au-dessus du texte dit à qui écrire, et « Bonjour, » seul est l'usage quand on écrit à une adresse de comptabilité.

**Avertissement** : « pas une mise en demeure formelle » est la bonne formule. Le texte ferme, avec délai, pourrait être retenu comme interpellation suffisante au sens de l'article 1344 du code civil (cité de mémoire, Légifrance inaccessible) ; cela joue en faveur de l'utilisateur et l'écran ne promet plus le contraire.

**Conseil sous 8 jours** : suffit à éviter la relance ferme à J+1 ou un dimanche.

## Ce qui manque

**Avant de montrer l'outil à de vrais freelances, sans paiement**
- Rien de bloquant côté métier.
- Corriger les deux phrases de la politique de confidentialité (point 1).
- Dire aux testeurs que les pages légales sont en brouillon.
- Laisser le plan Pro inactif : le prix n'a pas de libellé fiscal et les CGU ne sont pas tranchées.

**Avant d'encaisser un euro**
- 2.4, 2.5, 2.6 et les champs `[À COMPLÉTER]`.
- Le prix affiché sur `/app/abonnement`, là où l'on s'engage.
- La mention sur la plateforme agréée (point 2).

**Utile plus tard, si le produit est poursuivi** : la liste V1.1 du premier rapport, inchangée, avec en tête la date de dernière relance et l'import.

**Hors sujet** : inchangé (pénalités calculées, mise en demeure, envoi d'e-mails, banque, émission).

## Marché et prix

**Calendrier de la facturation électronique au 8 décembre 2026**
- Réception obligatoire pour toutes les entreprises depuis le 1er septembre 2026 ; émission et e-reporting au 1er septembre 2027 pour PME et micro-entreprises (Pennylane, mis à jour le 9 novembre 2026 ; LegalVision, 24 novembre 2026).
- Le 3 novembre 2026, l'Assemblée a adopté l'amendement I-3426 au PLF 2027 (101 voix contre 74), qui exonérait micro-entreprises, PME et exploitants agricoles. Il est tombé le 4 novembre avec le rejet de la première partie du budget (Solutions Numériques, 4-5 novembre ; LegalVision).
- Le 28 novembre, le Sénat a rejeté les amendements d'allègement : seuils de 150 ou 250 € par facture, de 85 000 ou 150 000 € de chiffre d'affaires (Économie Matin, 4 décembre 2026).
- Le Gouvernement s'est opposé à l'exonération (LegalVision).
- Le budget n'est pas définitivement adopté. Un résultat de recherche annonce le vote solennel au Sénat le 9 décembre puis une commission mixte paritaire mi-décembre ; je n'ai pas vérifié ces dates sur une page.
- Conclusion : calendrier maintenu, avec un risque politique réel mais minoritaire de report. À revérifier après la commission mixte paritaire.
- Les micro-entrepreneurs en franchise de TVA sont dans le champ : assujettis qui ne collectent pas la TVA. Des amendements adoptés à l'Assemblée, encore soumis à la navette selon l'article, visaient à dispenser leurs clients de la réception, ce qui confirme qu'ils sont visés par le droit actuel (Legifiscal, 5 novembre 2026).

**Une niche que je surestimais au premier passage**
- Les ventes aux particuliers et à l'étranger relèvent de l'e-reporting, données de paiement comprises, à la même date (Journal du Net, 3 novembre 2026, auteur lié à un éditeur de plateforme ; Legifiscal).
- Ces freelances auront donc eux aussi une plateforme qui connaît leurs encaissements. Des « trois niches » du premier rapport, il ne reste que « ma plateforme relance mal ».

**Offres gratuites relues aujourd'hui sur les sites des éditeurs**
- **Henrri** : plan gratuit avec émission et réception de factures électroniques via une plateforme agréée partenaire, suivi des paiements et relance manuelle des impayés ; la relance automatique est dans le plan payant. C'est le périmètre exact de Suivi Factures, émission conforme en plus, à 0 €.
- **Indy Essentiel** : 0 €, devis et factures illimités, facturation électronique, suivi automatique des paiements. Relances automatiques à partir de Plus, 9 € HT par mois en annuel ou 12 € en mensuel (grille « sociétés » ; grille micro non lue).
- **Abby Basique** : 0 €, devis et factures illimités, facturation électronique. Relances automatiques à partir de Plus, 15 € HT. La page ne dit rien du suivi des paiements en gratuit.
- **Qonto Facturation** : « gratuit et illimité, avec ou sans compte pro », plateforme agréée, statuts envoyée / acceptée / payée et relances automatiques annoncés. La page ne dit pas si ces deux fonctions sont dans le gratuit sans compte.

**Conséquence**
- Le marché donne le suivi et la relance manuelle, et vend l'automatisation entre 9 et 15 € HT. Suivi Factures vend 4 € ce que Henrri donne, sans émettre la facture et en demandant une ressaisie.
- L'hypothèse à risque n° 3 du brief (« le suivi seul vaut un abonnement ») est tranchée : non.
- L'hypothèse n° 1 (« au moins quatre freelances sur dix sans outil ») a moins de neuf mois de validité légale en B2B.
- Le plafond de 10 factures reste contournable par suppression. C'est sans importance tant que personne n'a de raison de payer.

**Faut-il poursuivre : non, pas tel que positionné.** Ne financez ni juriste, ni Stripe réel, ni V1.1 sur ce positionnement. Trois issues, de la moins coûteuse à la plus coûteuse :

1. **Arrêter ici.** Les textes de relance et la règle de statut sont réutilisables.
2. **Test à coût nul.** Montrer l'app telle quelle, plan Pro inactif, à dix freelances. Critère d'arrêt : moins de quatre sans outil de facturation, ou aucun qui revienne après trois semaines. Je m'attends à un échec, mais c'est le test que prévoit le brief.
3. **Repositionner.** Un outil de relance gratuit, sans registre saisi à la main, alimenté par import depuis la plateforme agréée de l'utilisateur. Sa valeur : la qualité des textes, l'historique des relances, le délai moyen par client, et un troisième texte « client professionnel » rappelant pénalités et indemnité de 40 €. La disposition à payer n'est pas démontrée : les plateformes vendent déjà la relance automatique.

## Non vérifié
- Le texte final du PLF 2027 : le vote solennel et la commission mixte paritaire ne sont pas passés à la date des sources (4 décembre 2026).
- Les pages officielles : impots.gouv.fr (« Je passe à la facturation électronique ») et Légifrance ont renvoyé une erreur 403. Le calendrier et l'inclusion des micro-entrepreneurs en franchise reposent sur des sources secondaires concordantes et sur la fiche Service-Public F31808, qui donne septembre 2027 pour PME et micro-entreprises.
- Articles 1344 du code civil et 28 du RGPD : cités de mémoire.
- Le contenu exact des paliers gratuits d'Abby (suivi des paiements) et de Qonto sans compte (relances) ; la grille Indy propre aux micro-entrepreneurs ; Tiime, Freebe et Shine, non consultés.
- Les quatre statuts obligatoires du cycle de vie (dont « encaissée ») : non relus aujourd'hui, sources du premier passage.
- Le rendu réel à l'écran : jugé sur le code, sans lancer l'application.
- Relèvent d'un juriste : rétractation et médiation pour des abonnés professionnels (2.5), clause de sous-traitance (2.6), responsabilité, transferts hors UE, et la portée d'une relance avec délai au regard de la mise en demeure.

## Sources
- [LegalVision — Facturation électronique pour les TPE-PME : un calendrier sous tension (24 novembre 2026)](https://www.legalvision.fr/cabinet-formalites-juridiques/tribune-juridique/facturation-electronique-pme-calendrier-2027/)
- [Économie Matin — rejet des assouplissements au Sénat (4 décembre 2026)](https://www.economiematin.fr/?p=246050)
- [Solutions Numériques — amendement I-3426 adopté puis tombé (4-5 novembre 2026)](https://www.solutions-numeriques.com/facture-electronique-gel-de-la-reforme-pour-les-tpe-et-les-pme/)
- [Legifiscal — amendements au PLF 2027 sur les assujettis en franchise (5 novembre 2026)](https://www.legifiscal.fr/actualites-fiscales/4720-plf-2027-amendement-supprimerait-obligation-facturation-electronique-micro-entrepreneurs-assujettis.html)
- [Pennylane — dates clés et calendrier (mis à jour le 9 novembre 2026)](https://www.pennylane.com/fr/fiches-pratiques/facture-electronique/facturation-electronique-dates-cles-et-calendrier)
- [Journal du Net — ce que les auto-entrepreneurs devront faire en septembre 2027 (3 novembre 2026)](https://www.journaldunet.com/fintech/1557199-facture-electronique-ce-que-les-auto-entrepreneurs-devront-vraiment-faire-en-septembre-2027/)
- [Service-Public Entreprendre F31808 — mentions de facture, échéance 2027 pour PME et micro-entreprises](https://entreprendre.service-public.gouv.fr/vosdroits/F31808)
- [Service-Public Entreprendre F23211 — pénalités dès le lendemain de l'échéance, indemnité de 40 € (vérifiée le 7 août 2026)](https://entreprendre.service-public.gouv.fr/vosdroits/F23211)
- [impots.gouv.fr — facturation électronique et plateformes agréées (sans calendrier par taille)](https://www.impots.gouv.fr/facturation-electronique-et-plateformes-agreees)
- [Henrri — tarifs](https://www.henrri.com/tarifs/)
- [Indy — tarifs](https://www.indy.fr/tarifs/)
- [Abby — tarifs](https://abby.fr/tarifs)
- [Qonto — facturation pour freelances](https://qonto.com/fr/invoicing/freelance)

# Expert facturation et recouvrement amiable pour indépendants — suivi-factures — mode note — 2026-12-09

## Note de l'idée

Note rendue à partir de mes deux rapports du 8 décembre 2026 (`/home/user/ajc_11/apps/suivi-factures/docs/expert.md`) et du brief (`/home/user/ajc_11/apps/suivi-factures/docs/brief.md`). Deux points ont été revérifiés aujourd'hui : un chiffre manquait pour le premier critère, et le calendrier de la réforme pouvait avoir bougé.

| Critère | Note | Chiffres vérifiés | Source |
|---|---|---|---|
| Le problème est réel et fréquent | 4/5 | Retard de paiement moyen en France de 13,4 jours fin 2025 ; plus d'une grande entreprise sur deux règle ses fournisseurs au-delà du délai légal (page publiée le 24 septembre 2026, lue aujourd'hui). Aucun chiffre propre aux freelances n'a été vérifié, d'où 4 et non 5. | https://www.banque-france.fr/fr/actualites/rapport-de-lobservatoire-des-delais-de-paiement-2025 |
| Quelqu'un paierait pour ça | 1/5 | Le brief demande 4 € par mois pour le suivi et la relance manuelle. Henrri les donne à 0 €, avec l'émission conforme en plus. Le marché ne fait payer que la relance automatique : 9 ou 12 € HT chez Indy, 15 € HT chez Abby. | https://www.henrri.com/tarifs/ ; https://www.indy.fr/tarifs/ ; https://abby.fr/tarifs |
| Peu d'alternatives gratuites | 1/5 | 4 offres à 0 € relevées sur les sites des éditeurs le 8 décembre : Henrri, Indy Essentiel, Abby Basique, Qonto Facturation. S'y ajoute le tableur. | mêmes adresses ; https://qonto.com/fr/invoicing/freelance |
| Simple à construire | 5/5 | 3 fonctions, 5 champs par facture, 2 textes de relance, 0 service tiers ; comptes, paiement et pages légales viennent du socle. | `/home/user/ajc_11/apps/suivi-factures/docs/brief.md` |
| Peu de risque légal ou réglementaire | 2/5 | L'émission par plateforme agréée devient obligatoire le 1er septembre 2027 pour les PME et micro-entreprises, dans moins de 9 mois : le client « sans logiciel de facturation » disparaît en B2B. Le Sénat a rejeté les allègements le 28 novembre 2026. 3 points restent à trancher par un juriste (prix HT/TTC, CGU consommateur, sous-traitance RGPD). Le produit lui-même est peu exposé : ni pénalités calculées, ni mise en demeure. | https://entreprendre.service-public.gouv.fr/vosdroits/F31808 ; https://www.economiematin.fr/?p=246050 ; https://www.legalvision.fr/cabinet-formalites-juridiques/tribune-juridique/facturation-electronique-pme-calendrier-2027/ |

Total : 13/25. Ce qui pèse le plus : le suivi et la relance manuelle que l'idée vend 4 € par mois sont donnés à 0 € par au moins un concurrent qui émet aussi la facture, et l'obligation du 1er septembre 2027 retire la cible.

## Non vérifié
- **Vote au Sénat** : le vote solennel sur le PLF 2027 était annoncé pour aujourd'hui, 9 décembre, puis une commission mixte paritaire mi-décembre. Je n'ai trouvé aucun compte rendu du résultat. Un report voté pour les micro-entreprises remonterait la note du dernier critère, pas celles des critères 2 et 3 ; à revérifier après la commission mixte paritaire.
- **Chiffres propres aux freelances** : « 53 % des freelances ont du mal à se faire payer rapidement » (Malt/BCG, cité par un tiers) et « 89 % des entreprises touchées » (Coface) n'ont été vus que dans des résultats de recherche. Je ne les ai pas retenus pour la note.
- **Paliers gratuits** : le suivi des paiements chez Abby et les relances chez Qonto sans compte ne sont pas précisés sur leurs pages. La note des critères 2 et 3 tient sur Henrri et Indy seuls.
- **Simple à construire** : chiffres tirés du brief, pas du code, que ce mode ne fait pas relire.

## Sources
- [Banque de France — Rapport de l'Observatoire des délais de paiement 2025 (24 septembre 2026)](https://www.banque-france.fr/fr/actualites/rapport-de-lobservatoire-des-delais-de-paiement-2025)
- [Henrri — tarifs](https://www.henrri.com/tarifs/)
- [Indy — tarifs](https://www.indy.fr/tarifs/)
- [Abby — tarifs](https://abby.fr/tarifs)
- [Qonto — facturation pour freelances](https://qonto.com/fr/invoicing/freelance)
- [Service-Public Entreprendre F31808 — échéance 2027 pour PME et micro-entreprises](https://entreprendre.service-public.gouv.fr/vosdroits/F31808)
- [Économie Matin — rejet des assouplissements au Sénat (4 décembre 2026)](https://www.economiematin.fr/?p=246050)
- [LegalVision — calendrier sous tension (24 novembre 2026)](https://www.legalvision.fr/cabinet-formalites-juridiques/tribune-juridique/facturation-electronique-pme-calendrier-2027/)
