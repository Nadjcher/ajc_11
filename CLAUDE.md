# Usine à SaaS

Chaque SaaS vit dans `apps/<slug>/`, copié depuis `template/` (Next.js, TypeScript, Tailwind, Vitest, Playwright).
On avance par étapes avec `/usine <étape> <slug>` : cadrage → spec → build → qa → lancement.

## Règles
- Une étape par session. La mémoire, ce sont les fichiers `apps/<slug>/docs/*.md`, pas la conversation.
- Lire uniquement les fichiers nécessaires à l'étape. Ne jamais relire tout le dépôt.
- « Terminé » veut dire `npm run gate` vert dans `apps/<slug>/`, sortie à l'appui. Jamais « ça devrait marcher ».
- Interdit pour passer au vert : sauter ou supprimer un test, affaiblir une assertion, modifier `scripts/gate.sh`.
- Ne pas modifier `template/` pendant le travail sur une app.
- Aucune dépendance ajoutée sans besoin écrit dans la spec.
- Aucun secret dans le dépôt : variables dans `.env.local`, noms listés dans `.env.example`.
- En cas de doute sur le besoin, poser la question plutôt que deviner.
