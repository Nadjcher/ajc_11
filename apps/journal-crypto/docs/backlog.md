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

## Trouvé pendant le build de Suivi Factures (8 décembre 2026)

Défaut confirmé par un test navigateur, non corrigé : rouvrir un trade que l'on vient de modifier affiche l'ancienne valeur dans le formulaire (prix de sortie passé de 110 à 150, le formulaire rouvert montre 110 ; la liste, elle, est juste). Enregistrer sans regarder réécrirait donc l'ancienne valeur. Cause : le navigateur garde le formulaire de la visite précédente. Correction connue (appliquée dans Suivi Factures) : donner au formulaire une clé qui dépend des données du trade, et ajouter le test « modifier deux fois ».

## Écartés de la révision après relecture de l'expert crypto (8 décembre 2026)

Décision de l'humain, raisons à l'appui. Le détail est dans `docs/expert.md`.

| Point de l'expert | Raison du report |
|---|---|
| Élargir la liste d'erreurs (peur de rater le mouvement, revanche, sortie trop tôt, pas de stop ou stop déplacé) | Trop de catégories dès la première version ralentiraient la saisie après un trade. À enrichir après retours d'utilisateurs. |
| Afficher « 5 € TTC par mois » ou la mention de franchise de TVA | Dépend de la structure juridique et du régime de TVA réels. Libellé prudent conservé jusqu'à validation par un juriste. |
| Plafond gratuit de 20 trades face à un concurrent gratuit sans plafond | Choix produit assumé : conservé pour mesurer l'usage et la conversion, à revoir seulement si les retours montrent qu'il bloque trop tôt. |

