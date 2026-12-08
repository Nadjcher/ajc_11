# Backlog V1.1 — Journal Crypto

Défauts mineurs relevés par le QA et volontairement reportés. Aucun n'empêche la livraison.

| # | Défaut | Source |
|---|---|---|
| 1 | Une paire très longue se coupe en laissant une lettre seule sur la dernière ligne. | QA, tour 3 |
| 2 | Le séparateur « · » peut se retrouver en début de ligne sur petit écran. | QA, tour 3 |
| 3 | Message d'erreur peu clair pour un nombre mal formé (« .5 », « 5. », plus de 12 chiffres). | QA, tour 3 |
| 4 | La page « introuvable » d'un trade répond avec le code HTTP 200 au lieu de 404. | QA, tour 3 |
| 5 | `/app/abonnement` n'affiche pas le prix (5 € par mois) à l'endroit où l'on s'engage. | QA ciblé du 8 décembre 2026 |
| 6 | Boutons désactivés peu contrastés (2,1:1 sur la partie foncée du bouton principal) ; exemptés par la norme. | QA apparence, tour 1 |

Corrigé depuis le QA ciblé, sans nouvelle passe QA : le nom est désormais validé par le serveur quand un utilisateur connecté le modifie (correction du socle, couverte par un test unitaire).

Corrigé après le tour 3 de la passe apparence, sans nouvelle passe QA : sur l'inscription, la connexion, le mot de passe oublié, la réinitialisation et la suppression de compte, le champ fautif est marqué (contour d'alerte et `aria-invalid` relié au message). Correction du socle, couverte par quatre tests navigateur (`e2e/champs.spec.ts`).
