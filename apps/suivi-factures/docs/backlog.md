# Backlog — Suivi Factures

**Produit arrêté le 8 décembre 2026, à repositionner avant toute reprise.** Décision de l'humain après le second passage de l'expert facturation (avis « à abandonner ou repositionner », voir `docs/expert.md`) : des offres gratuites couvrent le suivi et la relance manuelle, et la cible « sans logiciel de facturation » se réduit avec l'obligation d'émission électronique de septembre 2027. L'application fonctionne (QA : 15 critères OK) ; seul le défaut majeur du formulaire restauré par le navigateur a été corrigé après la QA. Réutilisables ailleurs : les deux textes de relance et la règle de statut. Rien de ce qui suit n'est à traiter tant que le positionnement n'est pas revu.

## Défauts mineurs de la QA de la reprise (tour 1), non traités

| # | Défaut |
|---|---|
| A | Sur la relance, l'objet et le message ne se lisent pas en entier sans défilement interne (375 px surtout). La copie est complète. |
| B | « Copié » s'efface trop tôt après un second clic (minuteur du premier clic non annulé). |

Points de l'expert au second passage, non traités : deux phrases de la politique de confidentialité qui contredisent la FAQ, mention de la plateforme agréée sur l'accueil, nombre de jours dans le texte ferme, alerte si le paiement précède l'émission, aide sous le champ nom.

## Défauts mineurs du QA (tour 1), reportés

Aucun ne touche à la logique métier ni à un parcours critique.

| # | Défaut | Pourquoi reporté |
|---|---|---|
| 1 | Pages légales en brouillon (champs « [À COMPLÉTER] »). | Dépend de l'identité réelle de l'éditeur et d'un juriste ; à remplir avant l'ouverture au public. |
| 2 | La page « introuvable » d'une facture répond avec le code HTTP 200 au lieu de 404. | Sans effet pour l'utilisateur, pages hors indexation. Même défaut que sur Journal Crypto. |
| 3 | Cibles tactiles de 24 px sur certains liens et boutons radio. | Confort, pas un blocage. |
| 4 | Après une erreur de formulaire, le focus n'est pas remis sur le champ fautif. | Le champ est marqué et le message relié ; amélioration d'accessibilité à faire sur le socle. |
| 5 | `/app/abonnement` n'affiche pas le prix à l'endroit où l'on s'engage. | Lié au libellé du prix (HT, TTC ou franchise de TVA), en attente de décision. |

## Points de l'expert facturation non traités dans la reprise du 8 décembre 2026

Voir `docs/expert.md`. En attente d'arbitrage de l'humain.

| Point | Nature |
|---|---|
| Prix « 4 € par mois » sans HT / TTC / franchise de TVA (2.4) | Indispensable selon l'expert, mais dépend du régime de TVA réel de l'éditeur. |
| Conditions calquées sur le droit de la consommation (2.5), rôle de sous-traitant sur les noms de clients (2.6) | À trancher par un juriste. |
| Total « Reste à encaisser », « En attente » renommé « Non échues » (2.11) | Utile. |
| « Dès qu'elle passe en retard » sur l'accueil (2.12) | Détail. |
| Date d'émission dans la relance, date de la dernière relance, « payée avec N jours de retard », client professionnel, alerte au-delà de 60 jours, import CSV | Utile en V1.1. |
| Plafond gratuit contournable (supprimer libère une place), prix face aux offres gratuites, facturation électronique obligatoire en septembre 2027 | Positionnement du produit. |
