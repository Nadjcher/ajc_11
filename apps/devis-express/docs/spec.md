Statut : validé

# Devis Express — spec
> Essai de la chaîne : spec validée par Claude à la demande de l'utilisateur, pas par relecture humaine.

## Parcours
1. L'artisan ouvre `/`, saisit le client et le numéro, ajoute ses lignes, choisit le taux de TVA et lit les totaux.
2. Il ferme la page ; en la rouvrant, il retrouve son devis.
3. Il ouvre `/apercu`, vérifie la présentation et imprime.

## Écrans
- `/` : champs « Client » et « Numéro de devis », formulaire d'ajout de ligne, liste des lignes avec suppression, choix de la TVA (20 %, 10 %, 5,5 %, 0 %), totaux, lien « Aperçu ». État vide : « Aucune ligne pour l'instant ». Erreur : message sous le formulaire.
- `/apercu` : numéro, client, tableau, totaux, bouton « Imprimer », lien « Modifier ». État vide : « Ce devis est vide » et lien de retour.

## Données
Un seul devis, dans le stockage local du navigateur : numéro, client, taux de TVA, lignes (désignation, quantité à deux décimales, prix unitaire HT). Montants calculés en centimes.

## Critères d'acceptation
- CA-1 : Étant donné un devis neuf, quand j'ouvre `/`, alors je vois « Aucune ligne pour l'instant » et un total TTC de 0,00 €.
- CA-2 : Quand j'ajoute « Pose carrelage », quantité 2,5, prix 40, alors la ligne apparaît avec un total de 100,00 € et le formulaire est vidé.
- CA-3 : Étant donné une ligne à 100,00 € HT, quand la TVA est à 20 %, alors je vois HT 100,00 €, TVA 20,00 €, TTC 120,00 € ; quand je passe à 10 %, alors TVA 10,00 € et TTC 110,00 €.
- CA-4 : Quand je valide une ligne sans désignation, avec une quantité nulle ou un prix négatif, alors un message d'erreur s'affiche et aucune ligne n'est ajoutée.
- CA-5 : Étant donné deux lignes, quand j'en supprime une, alors elle disparaît et les totaux sont recalculés.
- CA-6 : Étant donné un devis rempli, quand je recharge la page, alors je retrouve client, numéro, lignes et taux de TVA.
- CA-7 : Étant donné un devis rempli, quand j'ouvre `/apercu`, alors je vois le numéro, le client, les lignes, les totaux et un bouton « Imprimer ».
- CA-8 : Étant donné un devis vide, quand j'ouvre `/apercu`, alors je vois « Ce devis est vide » et un lien vers `/`.

## Dépendances
Aucune au-delà du gabarit.
## Variables d'environnement
Aucune.
