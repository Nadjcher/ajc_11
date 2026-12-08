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
Le gate doit être vert avant d'écrire la moindre fonction. Renommer ensuite le produit : `APP_NAME` et les champs connus de `src/legal/config.ts` (prix, service en une phrase). Les champs que seul l'humain connaît (raison sociale, SIRET, hébergeur…) restent `[À COMPLÉTER]` : ne jamais les inventer.

## Ce que le socle fournit déjà (ne pas le réécrire)
| Besoin | Où | Usage |
|---|---|---|
| Configuration | `src/env.ts` | Toute variable y est déclarée et validée ; lire via `env()`, jamais `process.env`. |
| Base | `src/db/` | `getDb()`. Postgres si `DATABASE_URL`, sinon base embarquée. Même SQL dans les deux cas. |
| Comptes | `src/auth/` | `requireUser()` côté serveur, `authClient` côté navigateur. Limitation de débit et contrôle d'origine inclus. |
| E-mails | `src/lib/mail/` | `getMailer().send({to, subject, text})`. Resend si la clé est fournie, sinon boîte de test lisible sur `/api/dev/outbox?to=…` (local et tests seulement). Modèles des e-mails de compte dans `src/auth/emails.ts`. |
| Paiement | `src/lib/billing/`, `src/features/billing/` | `getSubscription(db, userId)` et `isPro()` pour connaître le plan ; limites du plan gratuit dans `plan.ts`. Écran `/app/abonnement`. Le plan ne change que par `/api/billing/webhook` : ne jamais l'écrire ailleurs. Sans clés Stripe, paiement simulé sur `/dev/paiement` (local et tests seulement). |
| Pages légales | `src/legal/`, `/mentions-legales`, `/cgu`, `/confidentialite` | Textes génériques alimentés par `src/legal/config.ts`. Si l'app traite une donnée ou fait appel à un sous-traitant que ces textes ne décrivent pas, les compléter. Toute modification de fond des conditions : changer `TERMS_VERSION`. La production refuse de démarrer tant qu'il reste un `[À COMPLÉTER]`. |
| Acceptation des conditions | `src/auth/auth.ts` | Case à l'inscription, vérifiée par le serveur, qui enregistre lui-même la version et la date (`termsVersion`, `termsAcceptedAt`). Rien à faire dans l'app. |
| Données de l'utilisateur | `src/features/account/`, écran `/app/compte` | Export JSON et suppression du compte (mot de passe exigé, abonnement résilié d'abord). Chaque table de l'app se déclare dans `USER_DATA` (`data.ts`) : un test échoue sinon. |
| Journal | `src/lib/logger.ts` | Une ligne JSON par événement. Jamais de secret ni de saisie utilisateur. |
| Santé | `/api/health` | Vérifie la base. |
| Sécurité HTTP | `next.config.ts` | Politique de contenu stricte : tout service tiers s'y ajoute explicitement. |

## Ajouter une fonction : copier `src/features/projects/`
Une fonction = un dossier `src/features/<nom>/` :
- `table.ts` : la table Drizzle, avec `userId` référencé vers `user.id` (suppression en cascade) et indexé. Puis `npm run db:generate` et relire le SQL produit dans `drizzle/`. Déclarer la table dans `USER_DATA` (`src/features/account/data.ts`) avec ce que l'utilisateur doit retrouver dans son export ; une table rattachée à l'utilisateur par une autre table (pas de `userId` propre) s'exporte avec sa table parente et doit elle aussi disparaître en cascade.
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

## Page d'accueil (dernier critère, avant le QA)
Quand tous les critères passent, écrire la page d'accueil publique (`src/app/page.tsx`) et les balises titre/description des pages publiques, à partir du brief : titre, sous-titre, trois bénéfices, appel à l'action vers l'inscription, prix réel. Elle fait partie de l'app : le QA la juge comme le reste.
- Chaque bénéfice renvoie à une fonction livrée et testée. Dire aussi ce que le produit ne fait pas quand le client pourrait le croire.
- Aucun témoignage, chiffre client, logo ni garantie de résultat. Le test « la page d'accueil ne promet… » de `e2e/socle.spec.ts` reste vert ; ajouter un test qui vérifie que le prix affiché est celui de `src/legal/config.ts`.
- L'espace connecté reste hors des moteurs de recherche (`robots`).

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
- Next.js garde aussi en mémoire les formulaires déjà visités : un formulaire de modification rouvert montre la saisie de la visite précédente, pas les données enregistrées. Lui donner une `key` qui dépend des données (`key={JSON.stringify(objet)}`), revalider tout l'espace (`revalidatePath("/app", "layout")`) et tester « modifier deux fois le même objet ». La `key` ne suffit pas pour une saisie abandonnée (données inchangées) : entourer le formulaire d'un composant qui change de clé chaque fois que la page est cachée (voir `FreshOnShow` dans journal-crypto) et tester « saisir, annuler, rouvrir ».
- Le navigateur, lui aussi, restaure les saisies : après une sortie complète de l'app (adresse tapée, favori, autre site) puis le bouton Précédent, il remet dans les champs d'anciennes valeurs, y compris celles d'un autre formulaire de la page, et « Enregistrer » les écrit en base. Les champs de date et les listes sont touchés même quand les champs texte ne le sont pas. Mettre `autoComplete="off"` sur chaque `<form>` qui écrit des données (pas seulement sur les champs), et tester avec une vraie navigation complète : `page.goto("about:blank")` puis `page.goBack()`, en vérifiant tous les champs, dates comprises. Une navigation interne (clic sur un lien) ne déclenche pas ce défaut et ne le prouve pas.
- Deux pages gardées en mémoire partagent le même document : un groupe de boutons radio hors formulaire prend son `name` dans `useId()`, sinon l'ancienne page bloque la nouvelle.
- Une limite de plan se vérifie dans le repo, dans la même transaction que l'écriture (voir `createProject`), pas seulement dans l'écran.

## Fin
Coller la sortie complète de `npm run gate`. Lister ce qui dépend d'une clé ou d'un service non branché, et les champs `[À COMPLÉTER]` restants de `src/legal/config.ts`. Étape suivante : `/usine qa <slug>`.
