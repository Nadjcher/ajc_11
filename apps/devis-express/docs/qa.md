# QA devis-express — 2026-12-07
Verdict : LIVRABLE

Gate : `npm run gate` est VERT (aucun test sauté, critères couverts, types, lint, vitest, build, e2e). Les tests e2e `e2e/devis.spec.ts` prouvent bien chaque CA par des assertions sur le résultat visible (textes, totaux, valeurs des champs, URL), pas seulement le chargement de la page. J'ai ensuite rejoué chaque parcours moi-même avec un script Playwright jetable, sur l'app servie par `npm run start -- -p 3200`.

| Critère | Résultat | Preuve |
|---|---|---|
| CA-1 | OK | Sur `/`, devis neuf : « Aucune ligne pour l'instant » visible, total TTC « 0,00 € ». |
| CA-2 | OK | Ajout de « Pose carrelage », 2,5, 40 : 1 ligne, total de ligne « 100,00 € », trois champs du formulaire vides ensuite. |
| CA-3 | OK | À 20 % : HT 100,00 €, TVA 20,00 €, TTC 120,00 €. À 10 % : TVA 10,00 €, TTC 110,00 €. |
| CA-4 | OK | Désignation vide ou en espaces, quantité 0, prix -5, quantité « abc », prix 1.234, prix vide, quantité 0,001 : à chaque fois un message d'erreur adapté et le nombre de lignes ne change pas. |
| CA-5 | OK | Suppression d'une ligne parmi 4 : il en reste 3 et les totaux sont recalculés (TTC passé à 110 000 000 012,10 €). |
| CA-6 | OK | Après `reload` : client « Mme Durand », numéro « D-1 », lignes et TVA (valeur 1000) retrouvés. |
| CA-7 | OK | Sur `/apercu` : « Devis n° D-1 », « Client : Mme Durand », tableau des lignes, totaux HT/TVA/TTC, bouton « Imprimer » visible. |
| CA-8 | OK | `/apercu` avec un devis vide : « Ce devis est vide » visible et lien « Ajouter des lignes » vers `/`. |

Cas limites observés :
- **Double clic sur « Ajouter » :** une seule ligne ajoutée, aucune fausse erreur.
- **Caractères spéciaux :** `<script>alert(1)</script> "é&` s'affiche en texte, il n'est pas interprété.
- **Valeurs trop longues :** avec `maxlength` retiré, 200 caractères donnent « La désignation dépasse 120 caractères ». La saisie 100 000 × 1 000 000 € est acceptée et formatée sans casse.
- **Stockage local corrompu :** la page se charge normalement avec un devis vide.
- **Mobile 375 px :** pas de débordement horizontal sur `/` ni sur `/apercu` (scrollWidth 375 pour une fenêtre de 375), avec une désignation et un nom de client très longs. Les boutons Supprimer, Imprimer et Modifier sont cliquables.
- **Console navigateur :** aucune erreur ni warning, sur les trois contextes testés.
- **Recherche dans le code :** pas de `TODO`, `console.log`, secret ni donnée factice dans `src`.

## Défauts
1. [mineur] Une saisie invalide soumise moins de 500 ms après un ajout réussi est ignorée sans message. Pour reproduire : ajouter une ligne valide, puis valider tout de suite une désignation vide. Attendu : le message « La désignation est obligatoire ». Observé : aucun message, l'erreur n'apparaît qu'au second envoi. La protection anti double clic (`event.timeStamp - lastAdd.current < 500` dans `src/components/QuoteEditor.tsx`) est trop large. Aucun CA n'est touché, et un utilisateur humain atteint rarement ce délai.

## Non couvert
- L'impression réelle (dialogue du navigateur) : j'ai seulement vérifié que le bouton « Imprimer » est visible et cliquable.
- Le test « accès direct à une page protégée sans être connecté » ne s'applique pas : la spec ne prévoit ni connexion ni page protégée.
- Un seul navigateur (Chromium) a été testé.

## Suite donnée (après le rapport)
Défaut 1 corrigé : seul un second envoi sur formulaire vide est ignoré. Un test e2e couvre le double clic et la saisie invalide immédiate. Cette correction a été vérifiée par la barrière qualité, pas par un nouveau passage du QA.
