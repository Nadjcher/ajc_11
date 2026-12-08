---
name: lancement
description: Étape 5 de l'usine. Prépare la mise sur le marché d'une app jugée livrable par le QA (référencement, e-mails, annonces, liste de ce qu'il reste à faire avant d'ouvrir au public). À utiliser pour /usine lancement.
---
Prérequis : `apps/<slug>/docs/qa.md` porte `Verdict : LIVRABLE`. Lire `brief.md`, `expert.md` (aucun point « indispensable » ne doit rester ouvert), la page d'accueil de l'app et `src/legal/config.ts`.

Cette étape n'écrit que des textes : **aucun code**. La page d'accueil et les pages légales existent déjà dans l'app et ont été vues par le QA ; s'il faut les changer, c'est un retour à l'étape build, suivi d'un QA.

Produire dans `apps/<slug>/docs/lancement/` :

| Fichier | Contenu |
|---|---|
| `seo.md` | Dix requêtes visées avec l'intention derrière chacune ; idées de pages ou d'articles à écrire plus tard. |
| `emails.md` | Bienvenue, relance à J+3, et ceux que le modèle du produit justifie. Objet et corps. Préciser que l'app ne les envoie pas : ce sont des textes à brancher ou à envoyer à la main. |
| `annonces.md` | Trois messages de lancement adaptés à trois canaux où se trouve le client du brief. |
| `avant-ouverture.md` | Ce que l'humain doit faire avant d'ouvrir au public : champs `[À COMPLÉTER]` de `src/legal/config.ts`, relecture des pages légales par un juriste (avec les points propres à ce produit à lui signaler), parcours réel Stripe et e-mail, tout ce que `qa.md` liste comme non vérifié et tout ce que `expert.md` liste comme non vérifié ou à confirmer par un juriste. |

Règles :
- Aucune promesse que le produit ne tient pas : chaque bénéfice renvoie à une fonction livrée. Reprendre les limites du produit telles que la page d'accueil les dit.
- Aucun témoignage, chiffre client ou logo inventé.
- Rien n'est publié ni envoyé : tout reste en fichiers, l'humain décide.
