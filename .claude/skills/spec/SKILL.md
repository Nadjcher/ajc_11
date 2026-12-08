---
name: spec
description: Étape 2 de l'usine. Transforme un brief validé en spécification testable (parcours, écrans, données, critères d'acceptation numérotés). À utiliser pour /usine spec.
---
Lire `apps/<slug>/docs/brief.md` (doit commencer par `Statut : validé`). Lire aussi `apps/<slug>/docs/expert.md` (relecture du brief par l'expert du domaine) : les règles du métier qu'il signale entrent dans la spec, sous forme de règles et de critères. S'il n'existe pas, le signaler et s'arrêter. Produire `apps/<slug>/docs/spec.md`. Aucun code à cette étape.

```
Statut : brouillon

# <Nom> — spec
## Parcours
Pour chaque fonction du brief : les étapes de l'utilisateur, de l'arrivée au résultat.
## Écrans
Par écran : URL, ce qu'on y voit, ce qu'on peut y faire, états vide / chargement / erreur.
## Données
Entités, champs, types, qui peut lire et écrire quoi.
## Critères d'acceptation
- CA-1 : Étant donné …, quand …, alors … (résultat visible à l'écran).
## Dépendances
Services et paquets nécessaires, avec le critère qui les justifie.
## Variables d'environnement
Nom et rôle de chacune (jamais de valeur).
```

Règles :
- Chaque critère est vérifiable par un test navigateur : une action et un résultat visible. « L'interface est agréable » n'est pas un critère.
- Chaque fonction du brief a au moins un critère pour le cas normal et un pour un cas d'erreur.
- Rien qui ne soit dans le brief. Une bonne idée hors périmètre va dans une section « Plus tard ».
- Le socle fournit déjà comptes (e-mail et mot de passe, adresse vérifiée, mot de passe oublié), envoi d'e-mails, abonnement payant (une offre, plan gratuit limité), pages légales, acceptation des conditions, export et suppression du compte, base Postgres et isolation par utilisateur : ne pas les respécifier, s'appuyer dessus.
- Chaque donnée appartient à un utilisateur : prévoir un critère « un autre utilisateur ne la voit pas ».
- Spécifier seulement ce qui change par rapport au socle : ce que le plan gratuit limite, ce que l'abonnement débloque, les e-mails propres au produit. Plusieurs offres, paiement à l'unité et comptes d'équipe ne sont pas dans le socle : les signaler comme dépendance à construire s'ils sont requis.
- Le dernier critère porte sur la page d'accueil publique : ce qu'elle promet (tiré du brief), le prix affiché, l'appel à l'action. Elle est construite à l'étape build et jugée par le QA.
- Viser 8 à 15 critères. Au-delà, la première version est trop grosse : proposer de couper.
- Terminer en demandant à l'humain de relire puis d'écrire `Statut : validé` en première ligne.
