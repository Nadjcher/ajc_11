Statut : brouillon

# Bots Trading — brief
## Domaine
Trading automatisé de crypto-actifs pour particuliers débutants en France : robots de trading (grid, DCA, suivi de tendance), plateformes d'échange, et réglementation des services sur crypto-actifs (MiCA, AMF).

## Client
Le particulier français qui débute en crypto, a entendu parler des « bots de trading » et veut que son argent travaille sans rester devant les cours. Il a un compte sur une plateforme (Binance, Kraken, Bybit) et quelques centaines à quelques milliers d'euros.

## Problème
Il croit qu'un seul bot suffit. Or un bot qui gagne dans un marché sans tendance perd dans une forte hausse ou une forte baisse (idée de départ : une vidéo d'un formateur en trading, non vérifiée). Aujourd'hui il lance un bot au hasard sur sa plateforme, ou paie un abonnement à un outil qu'il ne sait pas régler, et il perd sans comprendre pourquoi.

## Promesse
Le bon bot au bon moment : plusieurs robots, chacun fait pour un type de marché, et l'outil active celui qui convient.

## Première version
1. **Connecter sa plateforme** par une clé d'accès sans droit de retrait, et fixer le montant confié aux bots.
2. **Choisir parmi trois bots**, expliqués en clair : achats réguliers (DCA), grille (marché sans tendance), suivi de tendance. Chacun dit dans quel marché il gagne et dans lequel il perd.
3. **Laisser l'outil activer le bot adapté** à l'état du marché (haussier, baissier, sans tendance), avec un plafond de perte qui arrête tout, et voir le résultat de chaque bot.

## Hors périmètre
Effet de levier et contrats à terme, conseil personnalisé, garde des fonds, retraits, copie des ordres d'autres traders, actions et devises, application mobile.

## Prix
- Gratuit en simulation (aucun ordre réel).
- Pro : 15 € par mois pour les ordres réels.

Pourquoi ce niveau : sous les outils tiers payants, relevés sur des comparatifs et non sur les sites des éditeurs, donc **estimation** : 3Commas de 15 à 50 $ par mois, Bitsgap de 23 à 30 $, Cryptohopper environ 24 $. Mais Pionex annonce 16 bots sans abonnement, et Binance et Bybit intègrent des bots grid et DCA sans frais autres que la commission.

## Hypothèses à risque
1. **Un éditeur sans agrément peut exploiter ce service.** Faire trader un robot avec l'argent d'un client ressemble à de la gestion de portefeuille de crypto-actifs, service qui exige un agrément de prestataire (PSCA) auprès de l'AMF depuis le règlement MiCA. La qualification exacte d'un bot n'a pas été trouvée : à faire trancher par l'expert puis par un juriste, avant toute ligne de code.
2. **L'outil sait reconnaître l'état du marché.** C'est le cœur de la promesse et un problème que les professionnels ne résolvent pas de façon fiable. Test : rejouer la règle de choix sur trois ans de cours et comparer à « acheter et garder ».
3. **Un débutant paie 15 € par mois** alors que sa plateforme lui offre des bots. Test : page d'accueil avec le prix, mesurer les inscriptions.
4. **Un débutant confie une clé d'accès à un inconnu.** Test : dix entretiens.

## Avis de cadrage
**Pas intéressant tel quel.**
- **Le marché donne déjà le produit.** Pionex, Binance et Bybit fournissent des bots grid et DCA sans abonnement ; 3Commas, Bitsgap et Cryptohopper ont une offre gratuite. Un nouvel entrant payant n'apporte que le « choix automatique du bot », qui est la partie non prouvée.
- **Le droit ferme probablement la porte.** Si le service est qualifié de gestion de portefeuille, il faut un agrément AMF, hors de portée d'une petite structure. Non vérifié : c'est la première question posée à l'expert.
- **Le risque retombe sur le client le plus fragile.** Un débutant, de l'argent réel et un automate : chaque perte devient un litige, et une clé d'accès volée un sinistre.
- **L'usine ne peut pas le vérifier.** Elle n'a ni compte de plateforme ni argent réel : la barrière ne prouverait qu'une simulation.

Idées voisines plus prometteuses :
1. **Simulateur de bots sur cours passés, sans argent réel.** Pour le même débutant : « voici ce qu'un bot grille aurait fait de 1 000 € pendant la baisse de 2022, et pendant la hausse suivante ». Il rend visible ce que dit la vidéo, sans clé d'accès ni ordre réel. À vérifier : ce que les outils existants offrent déjà en test sur historique, et si quelqu'un paierait.
2. **Suivi des bots dans Journal Crypto.** Pour celui qui a déjà des bots : noter chaque bot, son type et le marché du moment, et voir lequel gagne dans quelles conditions. Réutilise une app déjà livrable.

## Besoins techniques
Comptes : oui. Paiement : oui. E-mail : oui (comptes). Services tiers : oui, et c'est le point dur : connexion aux plateformes d'échange avec les clés d'accès des utilisateurs, et flux de cours.
