# Usine à SaaS

Une chaîne en cinq étapes pour passer d'une idée à un SaaS testé, pilotée par Claude Code, sur un socle commun.

```
/usine cadrage   mon-saas "idée en une phrase"   → apps/mon-saas/docs/brief.md
/usine spec      mon-saas                        → apps/mon-saas/docs/spec.md
/usine build     mon-saas                        → code, page d'accueil, barrière qualité verte
/usine qa        mon-saas                        → apps/mon-saas/docs/qa.md
/usine lancement mon-saas                        → apps/mon-saas/docs/lancement/
```

Après le cadrage et après la spec, relisez le fichier puis remplacez sa première ligne par `Statut : validé`. L'étape suivante refuse de démarrer sans cela.

## Le socle (`template/`)

| Brique | Choix | Pourquoi |
|---|---|---|
| Application | Next.js, TypeScript strict, Tailwind | Un seul langage du navigateur à la base. |
| Base de données | Postgres via Drizzle ; base embarquée (PGlite) en local et en test | Aucun service à installer pour développer ou tester, et le même SQL qu'en production. |
| Comptes | Better Auth, e-mail et mot de passe | Sessions en base, mots de passe hachés, adresse vérifiée par e-mail avant toute connexion, mot de passe oublié, limitation des tentatives, contrôle d'origine. |
| E-mails | Interface `Mailer` (`src/lib/mail/`) : Resend en production, boîte de test en local | Aucun compte tiers pour développer ou tester ; les tests lisent réellement les e-mails envoyés. |
| Paiement | Abonnement Stripe derrière l'interface `Billing` (`src/lib/billing/`), paiement simulé en local | Le plan vient uniquement des notifications signées de Stripe ; le simulateur emprunte le même chemin que le vrai. |
| Légal et RGPD | Pages `/mentions-legales`, `/cgu`, `/confidentialite` (`src/legal/`) ; acceptation des conditions à l'inscription ; export et suppression du compte sur `/app/compte` | Le serveur enregistre lui-même la version acceptée et la date. La suppression résilie l'abonnement puis efface tout ; un test échoue si une table liée à l'utilisateur n'est ni exportée ni effacée avec lui. |
| Isolation | Un `repo.ts` par fonction, filtré par utilisateur | Lire ou modifier la donnée d'un autre est impossible par construction, et testé. |
| Configuration | `src/env.ts`, validée au démarrage | Une app mal configurée refuse de démarrer au lieu d'échouer plus tard. |
| Sécurité HTTP | Politique de contenu stricte et en-têtes dans `next.config.ts` | Tout service tiers doit être autorisé explicitement. |
| Exploitation | Journal JSON, `/api/health` | Lisible par n'importe quel hébergeur. |

`src/features/projects/` est la fonction d'exemple : table, validation, accès aux données, actions, écran et tests. Toute nouvelle fonction la copie.

Le plan gratuit est limité à 3 projets (`src/features/billing/plan.ts`) ; l'abonnement lève la limite. Sans clés Stripe, le paiement est simplement désactivé et rien n'est limité.

Pas encore dans le socle : comptes d'équipe, factures personnalisées, plusieurs offres.

### Démarrer en local
```
cd template            # ou apps/<slug>
cp .env.example .env.local   # puis renseigner AUTH_SECRET : openssl rand -base64 32
npm install && npm run dev
```

### Mettre en production
1. Fournir `APP_URL` (en https), `AUTH_SECRET`, `DATABASE_URL` (Postgres), `RESEND_API_KEY` et `MAIL_FROM` (une adresse d'un domaine vérifié chez Resend). L'app refuse de démarrer s'il en manque une.
2. Compléter `src/legal/config.ts` (raison sociale, adresse, immatriculation, hébergeur, contact, médiateur…) : tant qu'il reste un `[À COMPLÉTER]`, les pages légales affichent un bandeau « brouillon » et l'app refuse de démarrer en production. Faites relire les trois pages par un juriste : ce sont des modèles génériques, pas un avis juridique.
3. Pour le paiement, fournir ensemble `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` (le prix de l'abonnement) et `STRIPE_WEBHOOK_SECRET`. Dans Stripe, déclarer la notification `https://<votre-domaine>/api/billing/webhook` pour les événements `customer.subscription.created`, `customer.subscription.updated` et `customer.subscription.deleted`, et activer le portail client.
4. Appliquer les migrations : `npm run db:migrate`.
5. `npm run build && npm run start`.

Avant d'ouvrir au public, faites un vrai parcours en mode test de Stripe (inscription, e-mail reçu, paiement, résiliation) : les appels réels à Stripe et à Resend ne sont pas exercés par les tests automatiques, seuls leurs adaptateurs le sont.

Les tentatives de connexion sont limitées de deux façons : par compte visé (10 essais par quart d'heure, quelle que soit l'adresse du client) et par adresse de client. La seconde lit l'en-tête `x-forwarded-for` : l'app doit être derrière un hébergeur ou un proxy qui l'écrit lui-même, et s'il y en a plusieurs en cascade, déclarez leurs adresses dans `TRUSTED_PROXIES` — sans cela, tous les visiteurs partageraient le même compteur. Chaque adresse e-mail reçoit au plus 5 e-mails de compte par heure, d'où que viennent les demandes.

Quand vous modifiez le fond des conditions générales, changez `TERMS_VERSION` dans `src/legal/config.ts` : chaque compte garde la version qu'il a acceptée et la date. Personne, pas même l'utilisateur connecté, ne peut modifier cette preuve par l'application.

La suppression d'un compte résilie d'abord ses abonnements chez Stripe ; si Stripe ne répond pas, la suppression est refusée et rien n'est effacé. Si un paiement aboutit pour un compte déjà supprimé (page de paiement restée ouverte), la notification de Stripe déclenche la résiliation de cet abonnement. Le client Stripe, son moyen de paiement et ses factures restent chez Stripe : la politique de confidentialité le dit, et c'est à vous de les y supprimer si une personne le demande.

Limites connues du kit légal : la preuve d'acceptation est enregistrée à l'inscription, avant la confirmation de l'adresse ; changer `TERMS_VERSION` ne redemande pas l'accord des comptes existants ; les textes sont des modèles pour un service vendu en France à des particuliers.

Pendant un retard de paiement (`past_due`), l'accès Pro est maintenu : réglez dans Stripe l'annulation de l'abonnement après les relances échouées, sinon cet accès durerait sans paiement.

`npm run db:migrate` utilise un outil de développement : lancez-le depuis l'étape de déploiement, avant d'installer en mode production.

Limites connues du socle : la politique de contenu autorise les scripts en ligne, exigés par le rendu statique de Next.js.

## Ce qui tient la qualité

Le principe : un garde-fou écrit dans une consigne peut être ignoré par le modèle ; un garde-fou placé dans le harness ne le peut pas. Les règles importantes sont donc du code, testé, qui s'exécute autour de l'agent.

| Garde-fou | Où | Ce qu'il fait |
|---|---|---|
| Contrôle avant action | `.claude/hooks/garde.mjs` | Refuse, avant exécution : modifier la barrière, la CI, les hooks ou les seuils de test ; sauter ou supprimer un test ; valider un brief ou une spec ; lire ou écrire un fichier de secrets ; push forcé, `reset --hard` ; suppression de données en masse ; migrer une base qui n'est pas locale ; déployer ; modifier le socle pendant une app. |
| Contrôle de fin de tour | `.claude/hooks/fin.mjs` | Si du code a changé depuis la dernière barrière verte, l'agent ne peut pas conclure sans la relancer ou dire que le travail n'est pas vérifié. |
| Barrière qualité | `npm run gate` | Aucun test neutralisé, un test navigateur par critère de la spec, aucun secret, dépendances sans faille grave connue, types, lint, migrations à jour, tests avec seuil de couverture, build, tests navigateur. |
| Intégration continue | `.github/workflows/ci.yml` | Hors de portée de l'agent : rejoue les tests des hooks, la barrière de chaque projet, puis les tests navigateur sur un vrai Postgres. |
| Agent QA | `.claude/agents/qa.md` | Séparé, sans outil d'édition, ne déclare « OK » que ce qu'il a vu fonctionner. Trois tours de correction au plus. |

Pour faire évoluer le socle ou les garde-fous eux-mêmes, un humain lance la session avec `USINE_SOCLE=1 claude`.

Limites à connaître :
- Le filtrage des commandes shell est un filet, pas une frontière étanche : une commande suffisamment détournée peut passer. La vraie frontière avec la production est de ne jamais donner à l'agent d'identifiants de production ; le déploiement et les migrations de production passent par la CI ou par vous.
- Les hooks s'appliquent aux sessions ouvertes sur ce dépôt. À vérifier une fois dans votre environnement : lancez une session et demandez un `git push --force` ; il doit être refusé avec le message « Garde-fou ».

## Ce qui tient le coût
- Les rôles (cadrage, spec, build, lancement) sont des skills chargés seulement à leur étape, pas des agents qui tournent en parallèle.
- Une étape par session : faites `/clear` entre deux étapes. La mémoire est dans `apps/<slug>/docs/`.
- Le socle évite de reconstruire et de re-tester comptes, base et sécurité à chaque projet.
- Le QA tourne sur Sonnet. Pour le build, `/model sonnet` suffit le plus souvent ; gardez un modèle plus puissant pour le cadrage et la spec, qui sont courts et décisifs.

## Apps
- `apps/devis-express/` : essai de la chaîne, construit sur la première version du gabarit (sans comptes ni base).
