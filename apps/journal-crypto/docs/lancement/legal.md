# Textes légaux de Journal Crypto : où ils sont, ce qu'il reste à faire

Mis à jour le 8 décembre 2026. Ce document remplace l'ancien brouillon de textes : les pages légales existent désormais dans l'application, et c'est là qu'elles se modifient.

## Où sont les textes

| Texte | Page | Fichier |
|---|---|---|
| Mentions légales | `/mentions-legales` | `src/app/mentions-legales/page.tsx` |
| Conditions générales d'utilisation et de vente | `/cgu` | `src/app/cgu/page.tsx` |
| Politique de confidentialité | `/confidentialite` | `src/app/confidentialite/page.tsx` |
| Identité de l'éditeur, prix, clauses à compléter | — | `src/legal/config.ts` |

## Ce que l'application fait déjà

- Les trois pages sont liées depuis le pied de chaque page et depuis l'inscription.
- L'inscription fait accepter les conditions ; le serveur enregistre la version acceptée et la date.
- Depuis « Mon compte », l'utilisateur exporte ses données et supprime son compte lui-même (mot de passe exigé, abonnement résilié d'abord).
- Tant qu'un champ vaut `[À COMPLÉTER]`, les pages affichent un bandeau « brouillon » et l'application refuse de démarrer en production.

## Ce qu'il reste à faire avant d'ouvrir au public

1. Remplir les champs `[À COMPLÉTER]` de `src/legal/config.ts` : éditeur, adresse, SIREN ou SIRET, TVA, directeur de la publication, contact, hébergeurs, médiateur, durée de conservation.
2. Faire écrire par un juriste les quatre clauses réservées : droit de rétractation, disponibilité et responsabilité, droit applicable, transferts de données hors de l'Union européenne.
3. Faire confirmer par un juriste les points propres à ce produit :
   - la frontière avec le conseil en crypto-actifs, activité réglementée : l'application n'affiche que des calculs sur la saisie de l'utilisateur, sans recommandation ; à revoir si un rappel par e-mail ou un commentaire automatique du bilan est ajouté ;
   - l'affichage du prix (« 5 € par mois ») : toutes taxes comprises ou mention de franchise de TVA, selon le régime de l'éditeur ;
   - toute mention d'une plateforme d'échange ou tout lien d'affiliation : aucun aujourd'hui, à ne pas ajouter sans avis.
4. Vérifier que le moment où une résiliation prend effet, tel que l'écrit `/cgu`, correspond au réglage du portail Stripe.
5. Toute modification de fond des conditions change `TERMS_VERSION` dans `src/legal/config.ts`. La nouvelle acceptation par les comptes existants n'est pas construite.

## Ce qui a changé dans les conditions avec la révision du 8 décembre 2026

L'article « Ce que le service n'est pas » ne dit plus « sans frais, sans effet de levier » : les frais saisis sont déduits du résultat, et ce sont les coûts de financement et la liquidation des positions à effet de levier qui ne sont pas calculés. Cette révision s'applique quand la spec révisée est validée et construite.
