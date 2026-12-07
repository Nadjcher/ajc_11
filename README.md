# Usine à SaaS

Une chaîne en cinq étapes pour passer d'une idée à un SaaS testé, pilotée par Claude Code, sur un socle commun.

```
/usine cadrage   mon-saas "idée en une phrase"   → apps/mon-saas/docs/brief.md
/usine spec      mon-saas                        → apps/mon-saas/docs/spec.md
/usine build     mon-saas                        → code + barrière qualité verte
/usine qa        mon-saas                        → apps/mon-saas/docs/qa.md
/usine lancement mon-saas                        → apps/mon-saas/docs/lancement/
```

Après le cadrage et après la spec, relisez le fichier puis remplacez sa première ligne par `Statut : validé`. L'étape suivante refuse de démarrer sans cela.

## Le socle (`template/`)

| Brique | Choix | Pourquoi |
|---|---|---|
| Application | Next.js, TypeScript strict, Tailwind | Un seul langage du navigateur à la base. |
| Base de données | Postgres via Drizzle ; base embarquée (PGlite) en local et en test | Aucun service à installer pour développer ou tester, et le même SQL qu'en production. |
| Comptes | Better Auth, e-mail et mot de passe | Sessions en base, mots de passe hachés, limitation des tentatives, contrôle d'origine. |
| Isolation | Un `repo.ts` par fonction, filtré par utilisateur | Lire ou modifier la donnée d'un autre est impossible par construction, et testé. |
| Configuration | `src/env.ts`, validée au démarrage | Une app mal configurée refuse de démarrer au lieu d'échouer plus tard. |
| Sécurité HTTP | Politique de contenu stricte et en-têtes dans `next.config.ts` | Tout service tiers doit être autorisé explicitement. |
| Exploitation | Journal JSON, `/api/health` | Lisible par n'importe quel hébergeur. |

`src/features/projects/` est la fonction d'exemple : table, validation, accès aux données, actions, écran et tests. Toute nouvelle fonction la copie.

Pas encore dans le socle : paiement, envoi d'e-mails (donc vérification d'adresse et mot de passe oublié), comptes d'équipe.

### Démarrer en local
```
cd template            # ou apps/<slug>
cp .env.example .env.local   # puis renseigner AUTH_SECRET : openssl rand -base64 32
npm install && npm run dev
```

### Mettre en production
1. Fournir `APP_URL`, `AUTH_SECRET` et `DATABASE_URL` (Postgres).
2. Appliquer les migrations : `npm run db:migrate`.
3. `npm run build && npm run start`.

Les tentatives de connexion sont limitées de deux façons : par compte visé (10 essais par quart d'heure, quelle que soit l'adresse du client) et par adresse de client. La seconde lit l'en-tête `x-forwarded-for` : l'app doit être derrière un hébergeur ou un proxy qui l'écrit lui-même, et s'il y en a plusieurs en cascade, déclarez leurs adresses dans `TRUSTED_PROXIES`.

`npm run db:migrate` utilise un outil de développement : lancez-le depuis l'étape de déploiement, avant d'installer en mode production.

Limites connues du socle : l'inscription révèle si une adresse est déjà utilisée (inévitable tant que la vérification par e-mail n'existe pas) ; la politique de contenu autorise les scripts en ligne, exigés par le rendu statique de Next.js.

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
