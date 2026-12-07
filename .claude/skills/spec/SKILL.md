---
name: spec
description: Étape 2 de l'usine. Transforme un brief validé en spécification testable (parcours, écrans, données, critères d'acceptation numérotés). À utiliser pour /usine spec.
---
Lire `apps/<slug>/docs/brief.md` (doit commencer par `Statut : validé`). Produire `apps/<slug>/docs/spec.md`. Aucun code à cette étape.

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
- Comptes et base de données : Supabase. Paiement : Stripe Checkout. Seulement si le brief le demande.
- Viser 8 à 15 critères. Au-delà, la première version est trop grosse : proposer de couper.
- Terminer en demandant à l'humain de relire puis d'écrire `Statut : validé` en première ligne.
