---
name: cadrage
description: Étape 1 de l'usine. Transforme une idée de SaaS en brief d'une page (cible, problème, offre, prix, périmètre de la première version). À utiliser pour /usine cadrage.
---
Produire `apps/<slug>/docs/brief.md`, une page au plus. Aucun code à cette étape.

Si l'idée est trop vague pour nommer un client précis, poser trois questions au plus avant d'écrire.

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
## Besoins techniques
Comptes, paiement, e-mail, services tiers : oui/non pour chacun.
```

Règles :
- Tout chiffre de marché non sourcé est marqué « estimation ». Ne pas inventer de statistiques.
- Si l'idée paraît faible, le dire dans « Hypothèses à risque » plutôt que l'enjoliver.
- Terminer en indiquant l'étape suivante, `/usine expert <slug>` : le brief est relu par l'expert du domaine avant que l'humain le valide en écrivant `Statut : validé` en première ligne.
