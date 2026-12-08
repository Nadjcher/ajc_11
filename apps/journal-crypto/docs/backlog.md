# Backlog V1.1 — Journal Crypto

Défauts mineurs relevés par le QA et volontairement reportés. Aucun n'empêche la livraison.

| # | Défaut | Source |
|---|---|---|
| 1 | Une paire très longue se coupe en laissant une lettre seule sur la dernière ligne. | QA, tour 3 |
| 2 | Le séparateur « · » peut se retrouver en début de ligne sur petit écran. | QA, tour 3 |
| 3 | Message d'erreur peu clair pour un nombre mal formé (« .5 », « 5. », plus de 12 chiffres). | QA, tour 3 |
| 4 | La page « introuvable » d'un trade répond avec le code HTTP 200 au lieu de 404. | QA, tour 3 |
| 5 | `/app/abonnement` n'affiche pas le prix (5 € par mois) à l'endroit où l'on s'engage. | QA ciblé du 8 décembre 2026 |
| 6 | Sur l'inscription, la connexion, le mot de passe oublié et la suppression de compte, le champ fautif n'est pas marqué (ni contour d'alerte ni `aria-invalid`) : l'erreur ne se lit que par le message. À corriger dans le socle. | QA apparence, tour 3 |
| 7 | Boutons désactivés peu contrastés (2,1:1 sur la partie foncée du bouton principal) ; exemptés par la norme. | QA apparence, tour 1 |

Corrigé depuis le QA ciblé, sans nouvelle passe QA : le nom est désormais validé par le serveur quand un utilisateur connecté le modifie (correction du socle, couverte par un test unitaire).
