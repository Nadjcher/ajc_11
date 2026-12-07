# Usine à SaaS

Une chaîne en cinq étapes pour passer d'une idée à un SaaS testé, pilotée par Claude Code.

```
/usine cadrage   mon-saas "idée en une phrase"   → apps/mon-saas/docs/brief.md
/usine spec      mon-saas                        → apps/mon-saas/docs/spec.md
/usine build     mon-saas                        → code + barrière qualité verte
/usine qa        mon-saas                        → apps/mon-saas/docs/qa.md
/usine lancement mon-saas                        → apps/mon-saas/docs/lancement/
```

Après le cadrage et après la spec, relisez le fichier puis remplacez sa première ligne par `Statut : validé`. L'étape suivante refuse de démarrer sans cela.

## Ce qui tient la qualité
- **Barrière qualité** (`npm run gate` dans l'app) : types, lint, tests unitaires, build, tests navigateur, aucun test sauté, et un test navigateur par critère d'acceptation de la spec. C'est un script : il ne coûte rien et ne se laisse pas convaincre.
- **Un seul agent séparé, le QA** : il n'a pas écrit le code, ne peut pas le modifier, et ne déclare « OK » que ce qu'il a vu fonctionner.
- **Trois tours de correction au plus**, puis la main revient à l'humain.

## Ce qui tient le coût
- Les rôles (cadrage, spec, build, lancement) sont des skills chargés seulement à leur étape, pas des agents qui tournent en parallèle.
- Une étape par session : faites `/clear` entre deux étapes. La mémoire est dans `apps/<slug>/docs/`.
- Le gabarit `template/` évite de régénérer le socle à chaque projet.
- Le QA tourne sur Sonnet. Pour le build, `/model sonnet` suffit le plus souvent ; gardez un modèle plus puissant pour le cadrage et la spec, qui sont courts et décisifs.

## Gabarit
Next.js, TypeScript, Tailwind, Vitest, Playwright. Supabase (comptes, données) et Stripe (paiement) sont ajoutés par app, seulement si le brief le demande.
