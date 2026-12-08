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
