---
description: Fait avancer un SaaS d'une étape (cadrage, spec, build, qa, lancement)
argument-hint: <étape> <slug> [idée en une phrase]
---
Arguments : $ARGUMENTS

Premier mot = étape, deuxième = slug (minuscules et tirets), le reste = idée (cadrage seulement).
Si l'étape ou le slug manque, ou si l'étape est inconnue, le dire et s'arrêter.

Exécuter **une seule étape**, puis s'arrêter avec un résumé de cinq lignes au plus et la commande de l'étape suivante.

| Étape | Prérequis | Action | Livrable |
|---|---|---|---|
| cadrage | une idée | skill `cadrage` | `apps/<slug>/docs/brief.md` |
| spec | brief validé | skill `spec` | `apps/<slug>/docs/spec.md` |
| build | spec validée | skill `build` | code, page d'accueil, gate vert |
| qa | gate vert | agent `qa` | `apps/<slug>/docs/qa.md` |
| lancement | QA « LIVRABLE » | skill `lancement` | textes de lancement, liste avant ouverture (aucun code) |

Si le prérequis manque, ne pas l'inventer : le signaler et s'arrêter.

Un brief ou une spec est « validé » quand sa première ligne est `Statut : validé`. Seul l'humain écrit cette ligne.

## Étape qa
1. Lancer l'agent `qa` avec uniquement : le slug. Ne lui transmettre ni résumé ni avis sur le code.
2. Écrire son rapport tel quel dans `apps/<slug>/docs/qa.md`.
3. Si le verdict est « À CORRIGER » : corriger avec le skill `build`, puis relancer l'agent `qa`.
4. Trois tours au maximum. Au-delà, s'arrêter et exposer à l'humain ce qui bloque.
