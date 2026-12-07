---
name: lancement
description: Étape 5 de l'usine. Prépare la mise sur le marché d'une app jugée livrable par le QA (page d'accueil, référencement, e-mails, annonces, brouillons légaux). À utiliser pour /usine lancement.
---
Prérequis : `apps/<slug>/docs/qa.md` porte `Verdict : LIVRABLE`. Lire `brief.md`, pas le code.

Produire dans `apps/<slug>/docs/lancement/` :

| Fichier | Contenu |
|---|---|
| `page-accueil.md` | Titre, sous-titre, trois bénéfices, objections et réponses, appel à l'action. Tiré du brief, dans les mots du client. |
| `seo.md` | Balises titre et description de chaque page publique, dix requêtes visées avec l'intention derrière chacune. |
| `emails.md` | Bienvenue, relance d'essai à J+3, fin d'essai. Objet et corps. |
| `annonces.md` | Trois messages de lancement adaptés à trois canaux où se trouve le client du brief. |
| `legal.md` | Brouillons de mentions légales, CGU/CGV et politique de confidentialité, avec en tête : « Brouillon à faire relire par un juriste avant publication. » Chaque champ inconnu (raison sociale, SIRET, hébergeur) reste marqué `[À COMPLÉTER]`. |

Puis intégrer la page d'accueil et les balises dans l'app avec le skill `build` (le gate doit rester vert).

Règles :
- Aucune promesse que le produit ne tient pas : chaque bénéfice renvoie à une fonction livrée.
- Aucun témoignage, chiffre client ou logo inventé.
- Rien n'est publié ni envoyé : tout reste en fichiers, l'humain décide.
