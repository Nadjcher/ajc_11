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
Le gate doit être vert avant d'écrire la moindre fonction. Renommer ensuite « Mon SaaS » (layout, pages, titres).

## Ce que le socle fournit déjà (ne pas le réécrire)
| Besoin | Où | Usage |
|---|---|---|
| Configuration | `src/env.ts` | Toute variable y est déclarée et validée ; lire via `env()`, jamais `process.env`. |
| Base | `src/db/` | `getDb()`. Postgres si `DATABASE_URL`, sinon base embarquée. Même SQL dans les deux cas. |
| Comptes | `src/auth/` | `requireUser()` côté serveur, `authClient` côté navigateur. Limitation de débit et contrôle d'origine inclus. |
| E-mails | `src/lib/mail/` | `getMailer().send({to, subject, text})`. Resend si la clé est fournie, sinon boîte de test lisible sur `/api/dev/outbox?to=…` (local et tests seulement). Modèles des e-mails de compte dans `src/auth/emails.ts`. |
| Paiement | `src/lib/billing/`, `src/features/billing/` | `getSubscription(db, userId)` et `isPro()` pour connaître le plan ; limites du plan gratuit dans `plan.ts`. Écran `/app/abonnement`. Le plan ne change que par `/api/billing/webhook` : ne jamais l'écrire ailleurs. Sans clés Stripe, paiement simulé sur `/dev/paiement` (local et tests seulement). |
| Journal | `src/lib/logger.ts` | Une ligne JSON par événement. Jamais de secret ni de saisie utilisateur. |
| Santé | `/api/health` | Vérifie la base. |
| Sécurité HTTP | `next.config.ts` | Politique de contenu stricte : tout service tiers s'y ajoute explicitement. |

## Ajouter une fonction : copier `src/features/projects/`
Une fonction = un dossier `src/features/<nom>/` :
- `table.ts` : la table Drizzle, avec `userId` référencé vers `user.id` (suppression en cascade) et indexé. Puis `npm run db:generate` et relire le SQL produit dans `drizzle/`.
- `input.ts` : le schéma Zod de la saisie, messages en français.
- `repo.ts` : l'accès aux données. Chaque fonction reçoit `(db, userId, …)` et filtre sur `userId`. Aucune importation de Next.js.
- `repo.test.ts` : sur base embarquée en mémoire (`createLocalDb()`), dont un test « un autre utilisateur ne peut ni lire ni modifier ».
- `actions.ts` : `"use server"`, puis dans l'ordre `requireUser()`, validation Zod, appel du repo, `revalidatePath`. Renvoyer un message d'erreur, ne pas lever pour une saisie invalide.
- Composants : la page est une coquille statique ; tout ce qui lit la session ou la base est dans un composant asynchrone sous `<Suspense>`.

## Boucle, un critère à la fois
1. Écrire le test e2e du critère dans `e2e/`, avec son identifiant dans le titre : `test("CA-3 : …")`. Importer `test` et `expect` depuis `./helpers`, pas depuis Playwright.
2. Le lancer et le voir échouer pour la bonne raison.
3. Écrire le minimum de code pour le faire passer.
4. `npm run gate`. Vert : critère suivant. Rouge : corriger la cause, pas le test.

## Règles
- Cette version de Next.js diffère de ce que tu connais : suivre `AGENTS.md` de l'app et lire le guide concerné dans `node_modules/next/dist/docs/` avant d'utiliser une API dont tu n'es pas sûr. Ne pas écraser `next.config.ts` : le modifier.
- Chaque écran gère ses états vide, chargement et erreur. Lisible à 375 px de large.
- Tout ce que l'interface interdit, le serveur l'interdit aussi, et un test le prouve en appelant le serveur directement.
- Tout nouveau service tiers : derrière une interface dans `src/lib/`, avec une implémentation de test, comme `mail/` et `billing/`. Sans clé disponible, le dire dans le résumé : ne pas simuler un succès.
- Pas de fonction, d'option ni de dépendance absente de la spec.
- Après deux échecs sur la même erreur, s'arrêter, relire le message complet et la doc, puis changer d'approche. Après quatre, demander à l'humain.

## Pièges déjà rencontrés
- Après une navigation interne, Next.js garde la page précédente dans le DOM, masquée : dans les tests, cibler les éléments visibles (`locator("[data-testid=x]:visible")`).
- Next.js ajoute son propre élément `role="alert"` : repérer les messages d'erreur par `data-testid`.
- Attendre la fin de l'hydratation avant d'agir sur un formulaire client (`main[data-ready=true]`, voir `AuthForm`), et désactiver l'envoi tant qu'elle n'est pas finie.
- Lire la session ou la base hors d'un `<Suspense>` fait échouer le build. `export const dynamic` est refusé : utiliser `await connection()` dans une route.
- L'authentification limite les tentatives par adresse : les tests passent par le `test` de `e2e/helpers.ts`, qui donne une adresse distincte à chacun.
- Un compte doit confirmer son adresse avant de se connecter : dans les tests, créer les comptes avec `signUp` de `e2e/helpers.ts`, qui suit le lien reçu (`mailLink`).
- Une limite de plan se vérifie dans le repo, dans la même transaction que l'écriture (voir `createProject`), pas seulement dans l'écran.

## Fin
Coller la sortie complète de `npm run gate`. Lister ce qui dépend d'une clé ou d'un service non branché. Étape suivante : `/usine qa <slug>`.
