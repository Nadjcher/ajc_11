---
name: cadrage
description: Étape 1 de l'usine. Transforme une idée de SaaS en brief d'une page (cible, problème, offre, prix, périmètre de la première version). À utiliser pour /usine cadrage.
---
Produire `apps/<slug>/docs/brief.md`, une page au plus. Aucun code à cette étape.

Si l'idée est trop vague pour nommer un client précis, poser trois questions au plus avant d'écrire.

## Avis sur l'idée, avant le brief
L'humain veut un avis juste, pas un encouragement. Avant d'écrire le brief, chercher ce que le client utilise déjà : deux ou trois alternatives réelles, avec leur prix relevé sur le site de l'éditeur si un outil de recherche web est disponible. Puis donner l'avis, dans la réponse et dans la section « Avis de cadrage » du brief :
- **À construire**, **Incertain** ou **Pas intéressant tel quel**, en un mot, puis les raisons.
- Chaque raison négative nomme un fait : un concurrent et son prix, une obligation et sa date, un usage. Pas de « marché saturé » sans noms. Ce qui n'a pas pu être vérifié est marqué « estimation ».
- Dans les deux sens : ne pas enjoliver une idée faible, ne pas condamner une idée sans preuve.
- Si l'avis n'est pas « À construire », proposer une ou deux idées voisines plus prometteuses : pour qui, pourquoi ce client paierait, comment le tester à bas coût. S'il n'y en a pas, l'écrire.

Si l'avis est « Pas intéressant tel quel », écrire quand même le brief de l'idée demandée, pour que l'expert puisse le contredire, et s'arrêter en demandant à l'humain s'il préfère cadrer une des idées voisines.

```
Statut : brouillon

# <Nom> — brief
## Domaine
Le métier de l'expert qui relira ce brief puis l'app, en une ligne précise (« facturation et recouvrement pour indépendants en France », pas « finance »).
## Client
Qui exactement (métier, taille), et dans quelle situation il a le problème.
## Problème
Ce qu'il fait aujourd'hui à la place, et ce que ça lui coûte.
## Promesse
Une phrase, sans jargon.
## Première version
Trois fonctions au plus. Chacune : ce que l'utilisateur peut faire, de bout en bout.
## Hors périmètre
Ce qu'on refuse de construire maintenant.
## Prix
Formule(s), prix, et pourquoi ce niveau (alternatives et leurs prix si connus).
## Hypothèses à risque
Les deux ou trois paris qui, s'ils sont faux, tuent le projet. Comment les tester à bas coût.
## Avis de cadrage
À construire | Incertain | Pas intéressant tel quel — les raisons, faits à l'appui, et les idées voisines proposées s'il y en a.
## Besoins techniques
Comptes, paiement, e-mail, services tiers : oui/non pour chacun.
```

Règles :
- Tout chiffre de marché non sourcé est marqué « estimation ». Ne pas inventer de statistiques.
- Si l'idée paraît faible, le dire en tête de la réponse et dans « Avis de cadrage », pas seulement dans « Hypothèses à risque ».
- Le brief est relu par l'expert du domaine dans la même étape (voir « Étape cadrage » de la commande `/usine`), avant que l'humain le valide en écrivant `Statut : validé` en première ligne.
