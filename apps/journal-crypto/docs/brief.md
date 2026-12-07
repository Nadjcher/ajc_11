Statut : brouillon

# Journal Crypto — brief

## Client
Un particulier qui débute en trading de cryptomonnaies (moins d'un an de pratique), avec un petit capital, qui passe ses ordres à la main sur une ou deux plateformes d'échange, le soir ou le week-end. Il a le problème après quelques semaines : il ne sait pas dire s'il gagne ou perd, ni pourquoi.

## Problème
Aujourd'hui il ne note rien, ou tient un tableur qu'il abandonne au bout de quelques jours. Il répète donc les mêmes erreurs (entrer sans plan, couper trop tard, trader sous le coup de l'émotion) sans les voir. Ce que ça lui coûte : de l'argent perdu sur des erreurs évitables, et l'impression de ne pas progresser.

## Promesse
Notez chaque trade en trente secondes et voyez, chiffres à l'appui, ce qui vous fait gagner et ce qui vous fait perdre.

## Première version
1. **Noter un trade.** L'utilisateur saisit la paire (texte libre, par exemple BTC/USDT), le sens (achat ou vente), le prix d'entrée, le prix de sortie, la quantité, la date, la raison de l'entrée et une erreur éventuelle choisie dans une courte liste (pas de plan, sortie trop tardive, position trop grosse, émotion). Il peut modifier et supprimer ses trades. Le gain ou la perte est calculé pour lui.
2. **Voir son bilan.** Une page de statistiques sur ses trades clôturés : résultat total, taux de réussite, gain moyen, perte moyenne, et le résultat cumulé par type d'erreur (« vos trades sans plan vous ont coûté X »).
3. **Plan gratuit et abonnement.** Gratuit jusqu'à 20 trades ; l'abonnement lève la limite.

## Hors périmètre
- Connexion aux plateformes d'échange et import automatique des trades.
- Cours en temps réel, graphiques de prix, alertes.
- Conseils, signaux d'achat ou de vente, classement de traders : l'app montre à l'utilisateur ses propres chiffres, elle ne lui dit jamais quoi acheter. C'est aussi ce qui la tient hors du conseil en investissement, activité réglementée.
- Fiscalité et déclaration des plus-values.
- Trades encore ouverts valorisés au prix du marché, frais et effet de levier détaillés.
- Application mobile, partage public, comptes d'équipe.

## Prix
Gratuit jusqu'à 20 trades, puis 5 € par mois. Pourquoi ce niveau : les journaux de trading établis (TraderSync, TradeZella, Edgewonk) visent des traders confirmés, à des tarifs de l'ordre de 20 à 50 $ par mois (estimation, à vérifier avant le lancement) ; un débutant avec un petit capital ne paiera pas ce prix, et son alternative réelle est un tableur gratuit.

## Hypothèses à risque
1. **Un débutant tient-il un journal plus de deux semaines ?** C'est le pari principal : la plupart abandonnent le tableur, rien ne prouve qu'ils n'abandonneront pas l'app. Test : faire utiliser la première version par 10 débutants pendant un mois et compter ceux qui notent encore un trade la quatrième semaine.
2. **Un débutant paie-t-il pour ça ?** Le public a peu de capital et beaucoup d'outils gratuits. Test : afficher l'offre payante dès la première version et mesurer combien atteignent la limite des 20 trades, puis combien paient.
3. **La saisie manuelle est-elle supportable ?** Sans import automatique, chaque trade se tape à la main. Acceptable pour quelques trades par semaine, pas pour un trader très actif. Test : mesurer le temps de saisie réel ; au-delà de trente secondes, simplifier le formulaire avant d'ajouter quoi que ce soit.

L'idée est honnêtement fragile sur le point 2 : le besoin est réel, la disposition à payer d'un débutant l'est moins. La première version sert à le mesurer à bas coût, pas à le supposer.

## Besoins techniques
- Comptes : oui (fournis par le socle).
- Paiement : oui (abonnement du socle ; la limite gratuite passe de 3 projets à 20 trades).
- E-mail : oui, uniquement ceux du socle (confirmation d'adresse, mot de passe oublié).
- Services tiers : aucun autre. Pas de fournisseur de cours, pas de connexion aux plateformes d'échange.
