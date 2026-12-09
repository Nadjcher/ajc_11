---
description: Fait avancer un SaaS d'une étape (cadrage, expert, spec, build, qa, lancement)
argument-hint: <étape> <slug> [idée en une phrase | domaine de l'expert]
---
Arguments : $ARGUMENTS

Premier mot = étape, deuxième = slug (minuscules et tirets), le reste = idée (cadrage) ou domaine (expert, si le brief n'a pas de section « Domaine »).
Si l'étape ou le slug manque, ou si l'étape est inconnue, le dire et s'arrêter.

Exécuter **une seule étape**, puis s'arrêter avec un résumé de cinq lignes au plus et la commande de l'étape suivante.

| Étape | Prérequis | Action | Livrable |
|---|---|---|---|
| cadrage | une idée | skill `cadrage`, puis agent `expert` en mode brief | `apps/<slug>/docs/brief.md` et `apps/<slug>/docs/expert.md` |
| expert | un brief (mode brief) ou un gate vert (mode app) | agent `expert` | `apps/<slug>/docs/expert.md` |
| spec | brief validé, relu par l'expert | skill `spec` | `apps/<slug>/docs/spec.md` |
| build | spec validée | skill `build` | code, page d'accueil, gate vert |
| qa | gate vert, app relue par l'expert | agent `qa` | `apps/<slug>/docs/qa.md` |
| lancement | QA « LIVRABLE », aucun point « indispensable » de l'expert resté ouvert | skill `lancement` | textes de lancement, liste avant ouverture (aucun code) |

Si le prérequis manque, ne pas l'inventer : le signaler et s'arrêter.

Un brief ou une spec est « validé » quand sa première ligne est `Statut : validé`. Seul l'humain écrit cette ligne.

L'ordre complet : cadrage (avec l'expert en mode brief) → spec → build → expert (app) → qa → lancement.

## Étape cadrage
Toute idée passe devant l'expert, sans que l'humain ait à le demander : le cadrage et la relecture du brief forment une seule étape.
1. Écrire le brief avec le skill `cadrage`.
2. Aussitôt après, lancer l'agent `expert` en mode `brief`, comme décrit à l'étape expert (slug, mode et domaine, rien d'autre : ni l'avis de cadrage ni un résumé).
3. Ajouter son rapport tel quel à `apps/<slug>/docs/expert.md`.
4. Montrer à l'humain, côte à côte : l'avis de cadrage, l'avis de l'expert, les erreurs « indispensable » et la section « Mieux à faire ». Si les deux avis divergent, le dire plutôt que les fondre.
5. Ne rien corriger dans le brief de sa propre initiative : l'humain choisit ce qu'il retient, puis valide le brief ou demande de cadrer une des pistes proposées.
L'étape `expert` reste disponible seule, pour faire relire un brief modifié.

## Étape expert
Le contrôle qualité vérifie que l'app fait ce que dit la spec ; l'expert vérifie que la spec dit ce qu'il faut. Il passe deux fois.
1. Mode : `brief` si `apps/<slug>/package.json` n'existe pas, `app` sinon.
2. Lancer l'agent `expert` avec uniquement : le slug, le mode, le domaine. Ne lui transmettre ni résumé ni avis.
3. Ajouter son rapport tel quel à la fin de `apps/<slug>/docs/expert.md` (un rapport par passage, le fichier garde l'historique).
4. Montrer à l'humain l'avis et les erreurs « indispensable ». Ne rien corriger de sa propre initiative : l'humain choisit ce qu'il retient.
   - Mode brief : les corrections retenues vont dans le brief **avant** sa validation.
   - Mode app : ce qui change le comportement décrit par la spec modifie la spec, que l'humain revalide ; le reste se corrige avec le skill `build`. Ce qui est écarté va dans `docs/backlog.md` avec la raison.
5. Un avis « À ABANDONNER OU REPOSITIONNER » arrête la chaîne : c'est à l'humain de décider de la suite.
6. Si une étape suivante est demandée sans relecture de l'expert, le signaler et s'arrêter. L'humain peut passer outre en le disant.

## Étape qa
1. Lancer l'agent `qa` avec uniquement : le slug. Ne lui transmettre ni résumé ni avis sur le code.
2. Écrire son rapport tel quel dans `apps/<slug>/docs/qa.md`.
3. Si le verdict est « À CORRIGER » : corriger avec le skill `build`, puis relancer l'agent `qa`.
4. Trois tours au maximum. Au-delà, s'arrêter et exposer à l'humain ce qui bloque.

## Page de l'atelier (à tenir à jour à chaque étape)
L'humain suit l'usine sur une page visuelle : https://claude.ai/artifact/DBAeVj2EKs33E3ApVKXkfc. Elle lit une base de données ; on la met à jour avec l'outil `ArtifactData` (le charger avec ToolSearch), sans republier la page.
À la fin de chaque étape, avant le résumé, mettre à jour le document `produits/<slug>` (le lire d'abord pour avoir sa `version`, puis `update` avec `if_version` ; le créer avec `set` pour un nouveau produit) :
- `ordre` (nombre, rang d'affichage), `name`, `pill` (état en quelques mots), `pillEtat` (`ok`, `warn`, `bad`, `human` ou `skip`), `etat` (`en-cours`, `prete`, `en-ligne`, `arretee` ou `essai`) ;
- `n.<poste>` pour le poste franchi, parmi `idee`, `cadrage`, `expert1` (expert sur le brief), `spec`, `build`, `expert2` (expert sur l'app), `qa`, `lancement` : `s` (même liste que `pillEtat` : `human` = attend une décision de l'humain, `bad` = arrêt, `warn` = réserve, `skip` = poste sauté), `t` (une ligne de 60 caractères au plus), `v` (le verdict tel que l'agent l'a rendu), `d` (deux à quatre phrases simples, sans jargon), `src` (chemin du fichier qui fait foi).
Mettre aussi à jour la collection `decisions` (un document par décision attendue de l'humain : `ordre`, `titre`, `detail` ; supprimer celles qui sont prises) et `reglages/page` (`maj` : la date du jour en toutes lettres).
N'écrire que ce qui est dans les fichiers du dépôt : un verdict non rendu ne s'invente pas. Si l'outil n'est pas disponible, le dire dans le résumé au lieu de passer sous silence.

### Portefeuille d'idées
La même page tient le portefeuille d'idées de l'humain, dans la collection `idees` (un document par idée : `titre`, `detail`, `statut`, `origine`, `creeLe` en date ISO, `ordre` nombre croissant, `slug` une fois cadrée). Statuts : `nouvelle` (à cadrer), `a-etudier`, `cadree`, `ecartee`. L'humain y ajoute ses idées lui-même.
- Si l'humain demande de cadrer « une idée du portefeuille » sans la donner, lire `idees` et lui proposer celles en `nouvelle`.
- Après un cadrage : passer l'idée correspondante à `cadree` avec son `slug` (la créer si elle n'y était pas).
- Quand l'humain arrête un produit ou une idée : la passer à `ecartee`, avec la raison en une phrase dans `detail`.
- Chaque piste de la section « Mieux à faire » de l'expert que l'humain n'a pas refusée s'ajoute en `a-etudier`, avec `origine` : « expert, sur <produit> ».
Ne jamais supprimer une idée de l'humain : seul lui le fait, depuis la page.

### Portefeuilles
La page est organisée par portefeuille : un thème qui regroupe des idées et le cycle de vie de leurs produits. Collection `portefeuilles` (`nom`, `detail` en une phrase, `ordre`). Chaque document de `produits` et de `idees` porte un champ `portefeuille` (l'identifiant du portefeuille).
- À la création d'un produit, lui donner le `portefeuille` de l'idée dont il vient ; à défaut, celui dont le thème correspond, sinon demander à l'humain. Ne créer un portefeuille que si l'humain le demande ou si aucun ne convient, et le lui dire.
- Une piste de l'expert ajoutée au portefeuille d'idées prend le `portefeuille` du produit relu.

### Plan de construction de l'app
Chaque document de `produits` peut porter un champ `plan`, que la page dessine en maquettes filaires : l'humain y voit comment l'app va se construire, écran par écran.
- `plan.ecrans` : un élément par écran de la spec, dans l'ordre du parcours : `nom`, `route`, `etat` (`a-faire`, `fait`, ou `a-vous` si l'écran attend une décision de l'humain), `blocs` (sept au plus, de haut en bas, chacun `{t, l}` avec `t` parmi `titre`, `texte`, `formulaire`, `bouton`, `liste`, `chiffres`, `tableau`, `image`, et `l` un libellé de 24 caractères au plus).
- `plan.criteres` : `{faits, total}` (critères d'acceptation vérifiés par un test vert) ; `plan.barriere` : `{faites, total}` (étapes de la barrière au vert).
- Étape spec : écrire le plan complet, tous les écrans en `a-faire`, d'après la section « Écrans » de la spec. Étape build : passer un écran à `fait` quand ses critères ont un test vert, et tenir les deux compteurs à jour. Ne dessiner que les écrans que la spec décrit.
- Un écran peut porter `capture` (`shots/<nom>.jpg`) : la page affiche alors l'écran réel par-dessus sa maquette. Les captures sont des fichiers publiés avec la page ; en ajouter demande de la republier, ce qui se fait à la demande de l'humain, pas à chaque étape.

### Note d'une idée
Chaque idée du portefeuille a son couloir sur la page, de l'idée au SaaS, et une note sur 25 : cinq critères de 1 (faible) à 5 (fort) dans le champ `note` du document `idees/<id>` : `probleme` (réel et fréquent), `paiement` (quelqu'un paierait), `concurrence` (peu d'alternatives gratuites), `construction` (simple à construire), `risque` (peu de risque légal ou réglementaire). Avec `notePar` (qui a noté) et `noteRaison` (une phrase, faits à l'appui).
- Le cadrage propose une note, `notePar` : « cadrage ». Après le rapport de l'expert, la réviser d'après ce qu'il a vérifié, `notePar` : « expert, d'après son rapport ».
- Une note se justifie comme un avis : pas de 4 ou 5 en `concurrence` sans avoir cherché les alternatives, pas de note sur ce qui n'a pas été vérifié (laisser le critère vide).
- Si `notePar` vaut « vous », c'est l'humain qui a noté : ne pas écraser sa note, lui dire en quoi celle de l'expert diffère.
