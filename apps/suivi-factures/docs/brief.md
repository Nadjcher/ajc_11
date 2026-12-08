Statut : brouillon

# Suivi Factures — brief
## Client
Le freelance qui facture seul, sans comptable au quotidien ni logiciel de facturation : développeur, graphiste, rédacteur, consultant. Il émet entre deux et quinze factures par mois depuis un modèle Word, Google Docs ou l'outil de son client. Le problème se pose le jour où il se demande « qui me doit de l'argent, et depuis quand ? ».

## Problème
Aujourd'hui il suit ses encaissements dans un tableur, dans sa tête ou en fouillant ses e-mails et son relevé bancaire. Il découvre les retards tard, et relancer lui coûte : il faut retrouver le numéro, le montant, la date d'échéance, puis trouver le ton. Résultat : des relances repoussées et de la trésorerie qui dort chez les clients.

## Promesse
Voyez en un coup d'œil qui vous doit de l'argent, et relancez en un copier-coller.

## Première version
1. **Enregistrer une facture émise** : client, numéro, montant, date d'émission, date d'échéance. La modifier, la supprimer, la marquer « encaissée » avec la date de paiement.
2. **Voir où en est son argent** : la liste filtrable par statut (en attente, en retard, encaissée), le statut étant déduit des dates et jamais saisi ; en tête, le total en attente et le total en retard, avec le nombre de jours de retard sur chaque facture.
3. **Obtenir un texte de relance** : pour une facture en retard, un message prêt à copier, composé à partir des données saisies (client, numéro, montant, échéance, jours de retard), avec deux tons : rappel courtois, relance ferme. Toujours le même texte pour les mêmes données.

## Hors périmètre
- Créer ou envoyer la facture elle-même (PDF, numérotation légale, mentions obligatoires).
- Envoyer la relance : l'app produit le texte, l'utilisateur l'envoie de sa propre messagerie.
- Connexion bancaire, rapprochement automatique, paiement en ligne.
- Paiements partiels, acomptes, avoirs, plusieurs devises, TVA.
- Pénalités de retard et indemnité de recouvrement calculées, mise en demeure : le texte de relance n'est pas un acte juridique.
- Relances automatiques, rappels par e-mail, équipe, export comptable.

## Prix
- Gratuit jusqu'à 10 factures enregistrées, toutes les fonctions.
- Pro : 4 € par mois, factures illimitées.

Pourquoi ce niveau : l'outil fait une seule chose, face à des logiciels de facturation complets vendus plus cher par mois (estimation, tarifs à vérifier avant lancement) et face au tableur, gratuit. Le prix doit rester inférieur à ce que rapporte une seule facture encaissée une semaine plus tôt. À tester : rien ne prouve qu'un freelance paie pour le seul suivi.

## Hypothèses à risque
1. **Le freelance ressaisit ses factures à la main.** S'il a déjà un outil de facturation, celui-ci suit sans doute les paiements et l'app fait doublon. Test : demander à dix freelances comment ils facturent et s'ils ont un suivi ; il en faut au moins quatre sans outil.
2. **Le blocage est bien la rédaction de la relance, pas la gêne de relancer.** Si c'est la gêne, un texte prêt ne suffit pas. Test : proposer à cinq freelances ayant une facture en retard le texte généré, et voir combien l'envoient dans la journée.
3. **Le suivi seul vaut un abonnement.** C'est le pari le plus fragile : le besoin est réel mais peut-être trop étroit pour payer chaque mois. Test : page d'accueil avec le prix affiché avant de construire davantage ; mesurer les inscriptions puis les passages au plan Pro au-delà de 10 factures.

## Besoins techniques
- Comptes : oui (fournis par le socle).
- Paiement : oui (abonnement du socle, plan gratuit limité à 10 factures).
- E-mail : oui pour les comptes seulement (fourni par le socle) ; aucun e-mail propre au produit.
- Services tiers : non. Aucune API externe, aucune connexion bancaire.
- Pages légales, export et suppression des données : fournis par le socle ; les factures saisies contiennent des noms de clients, donc des données de tiers, à mentionner dans la politique de confidentialité.
