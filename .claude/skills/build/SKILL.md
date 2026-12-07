---
name: build
description: Étape 3 de l'usine. Construit ou corrige l'app de apps/<slug> à partir de sa spec validée, tests d'abord, jusqu'au gate vert. À utiliser pour /usine build et pour corriger les défauts d'un rapport QA.
---
Lire `apps/<slug>/docs/spec.md` (doit commencer par `Statut : validé`). En correction, lire aussi `docs/qa.md`.

## Démarrage (si `apps/<slug>/package.json` n'existe pas)
```
mkdir -p apps/<slug> && git archive HEAD template | tar -x --strip-components=1 -C apps/<slug>
cd apps/<slug> && npm pkg set name=<slug> && npm install && npm run gate
```
Le gate doit être vert avant d'écrire la moindre fonction.

## Boucle, un critère à la fois
1. Écrire le test e2e du critère dans `e2e/`, avec son identifiant dans le titre : `test("CA-3 : …")`.
2. Le lancer et le voir échouer pour la bonne raison.
3. Écrire le minimum de code pour le faire passer. Logique métier dans `src/lib/` avec tests unitaires.
4. `npm run gate`. Vert : critère suivant. Rouge : corriger la cause, pas le test.

## Règles
- Cette version de Next.js peut différer de ce que tu connais : suivre `AGENTS.md` de l'app et lire le guide concerné dans `node_modules/next/dist/docs/` avant d'utiliser une API dont tu n'es pas sûr.
- Chaque écran gère ses états vide, chargement et erreur. Lisible à 375 px de large.
- Entrées utilisateur validées côté serveur. Droits d'accès vérifiés côté serveur, jamais seulement dans l'interface.
- Services tiers (Supabase, Stripe) : clés lues dans l'environnement, noms ajoutés à `.env.example`. Sans clé disponible, isoler l'appel derrière une fonction de `src/lib/` et le dire clairement dans le résumé : ne pas simuler un succès.
- Pas de fonction, d'option ni de dépendance absente de la spec.
- Après deux échecs sur la même erreur, s'arrêter, relire le message complet et la doc, puis changer d'approche. Après quatre, demander à l'humain.

## Pièges déjà rencontrés
- Après une navigation interne, Next.js peut garder la page précédente dans le DOM, masquée : dans les tests, cibler les éléments visibles (`locator("[data-testid=x]:visible")`).
- Next.js ajoute son propre élément `role="alert"` : repérer les messages d'erreur par `data-testid`, pas par ce rôle seul.
- Attendre la fin de l'hydratation avant d'agir dans un test (voir `main[data-ready=true]` dans `apps/devis-express`), et désactiver les boutons d'envoi tant qu'elle n'est pas finie.

## Fin
Coller la sortie complète de `npm run gate`. Lister ce qui dépend d'une clé ou d'un service non branché. Étape suivante : `/usine qa <slug>`.
