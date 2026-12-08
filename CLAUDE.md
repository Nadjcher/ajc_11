# Usine à SaaS

Chaque SaaS vit dans `apps/<slug>/`, copié depuis `template/` (Next.js, TypeScript, Tailwind, Drizzle sur Postgres, Better Auth, Zod, Vitest, Playwright).
On avance par étapes avec `/usine <étape> <slug>` : cadrage → expert → spec → build → expert → qa → lancement. L'agent `qa` vérifie que l'app fait ce que dit la spec ; l'agent `expert`, qui connaît le métier visé, vérifie que la spec dit ce qu'il faut.

## Garde-fous
Les interdits ne reposent pas sur ce fichier : ils sont appliqués par `.claude/hooks/` avant chaque action, et un tour ne se termine pas tant que du code modifié n'a pas repassé la barrière. Si une action est refusée, ne pas chercher à la contourner : expliquer à l'humain ce qui était visé.
Sont réservés à l'humain : valider un brief ou une spec, modifier la barrière, la CI, les hooks, les seuils de test, les secrets, le socle `template/`, déployer, migrer une base distante.

## Règles
- Une étape par session. La mémoire, ce sont les fichiers `apps/<slug>/docs/*.md`, pas la conversation.
- Lire uniquement les fichiers nécessaires à l'étape. Ne jamais relire tout le dépôt.
- « Terminé » veut dire `npm run gate` vert dans `apps/<slug>/`, sortie à l'appui. Jamais « ça devrait marcher ».
- Toute donnée d'un utilisateur passe par un `repo.ts` dont chaque fonction reçoit `userId` et filtre dessus, avec un test d'isolation. Toute page, action ou route privée commence par `requireUser()`.
- Aucune dépendance ajoutée sans besoin écrit dans la spec.
- Toute variable de configuration est déclarée dans `src/env.ts` et `.env.example`.
- En cas de doute sur le besoin, poser la question plutôt que deviner.
