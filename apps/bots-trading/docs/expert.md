# Expert trading automatisé de crypto-actifs (particuliers débutants, France) — bots-trading — mode brief — 2026-12-09
Avis : À ABANDONNER OU REPOSITIONNER

Fichier lu : /home/user/ajc_11/apps/bots-trading/docs/brief.md (statut : brouillon). L'avis de cadrage du brief (« pas intéressant tel quel ») est confirmé, et renforcé sur le droit.

## Verdict
Non : un débutant ne paiera pas 15 € par mois pour ce produit, et l'éditeur ne peut pas l'exploiter sans agrément. La seule chose que le brief apporte en plus du marché (l'outil choisit et active lui-même le bot, sans intervention du client) est précisément le critère que l'ESMA retient pour qualifier la gestion de portefeuille, service soumis à agrément PSCA, sans régime transitoire depuis le 2 juillet 2026. Le reste (grille, achats réguliers) est fourni sans abonnement par les plateformes agréées elles-mêmes, et le client décrit (« a un compte Binance ») n'existe plus sous cette forme : Binance ne sert plus les résidents français depuis le 1er juillet 2026.

## Erreurs métier
1. [indispensable] Hypothèse 1, « un éditeur sans agrément peut exploiter ce service » : tranchée, probablement non.
   - Pourquoi : MiCA ne définit pas l'« auto trading ». L'ESMA (Q&A 2463, réponse du 7 avril 2025) renvoie par analogie à sa doctrine MiFID. Cette doctrine (Q&A de 2012 sur l'exécution automatique de signaux, reprise dans le Supervisory Briefing copy trading de 2023) classe en gestion de portefeuille le service où l'exécution est automatique et ne demande aucune action du client.
   - Application au brief : à l'étape 3, c'est l'outil qui décide quelle stratégie tourne sur l'argent du client. C'est de la discrétion exercée pour son compte, que l'éditeur détienne les fonds ou non : la clé sans droit de retrait écarte la conservation, pas la gestion.
   - Différence avec 3Commas ou Bitsgap : chez eux, le client paramètre et lance lui-même son bot, ce qui leur permet de se présenter comme logiciel. Je n'ai pas vérifié leur statut réglementaire.
   - Risque secondaire : la fiche « ce bot gagne dans tel marché » suivie d'une activation peut tomber dans le conseil, dont l'ESMA juge le périmètre MiCA plus large que sous MiFID (Q&A 2882, juin 2026, relayé par l'AMF dans DOC-2006-23).
   - Correction : supprimer toute activation automatique d'ordres réels, ou abandonner le palier Pro. À faire confirmer par un avocat en droit financier avant tout code. L'AMF n'a pas de position publiée sur les bots à ma connaissance.
2. [indispensable] Client, « il a un compte sur Binance, Kraken, Bybit » : faux pour Binance.
   - Binance n'a pas obtenu d'agrément MiCA. Ordres spot annulés et trading coupé pour les résidents français au 1er juillet 2026, radiation de la liste PSAN le 2 juillet. Un seul média annonce la clôture des comptes au 31 décembre 2026.
   - Les ex-clients (environ 2 millions selon la presse) ont migré vers des plateformes agréées.
   - Correction mot pour mot : « Il a un compte sur une plateforme autorisée en France au titre de MiCA (Kraken, Bybit EU, Coinbase, Bitpanda) ».
   - L'AMF recommande de n'utiliser que des PSCA autorisés ; un outil qui se connecterait à une plateforme non autorisée serait indéfendable.
3. [indispensable] Section Prix et hypothèse 3 : le concurrent gratuit est déjà dans la plateforme agréée.
   - Bybit EU (agrément autrichien FMA, mai 2025) propose un bot DCA et un bot grille spot depuis le 24 septembre 2025, sans abonnement.
   - Les « achats réguliers » sont une fonction standard gratuite d'« achat récurrent » sur les plateformes (cité de mémoire pour Kraken).
4. [utile] « Trois bots, chacun fait pour un type de marché » : erreur de catégorie sur le DCA.
   - Des achats réguliers sont une méthode d'accumulation sans règle de sortie. Ils n'ont pas de « marché où ils gagnent » comparable à une grille. Les mettre sur le même plan induit le débutant en erreur.
   - Dans le vocabulaire des outils (3Commas), « DCA bot » désigne autre chose : un renforcement à la baisse avec prise de profit, bien plus risqué. Le brief doit dire lequel des deux il vise.
5. [utile] Bascule entre bots : coût ignoré.
   - Arrêter une grille quand la tendance part cristallise la perte, car la grille se retrouve chargée en crypto pendant la baisse.
   - Chaque bascule paie les commissions, de l'ordre de 0,1 % par ordre en spot (de mémoire).
   - Le test de l'hypothèse 2 doit inclure frais et écart de prix, et se comparer aussi à « achats réguliers seuls », pas seulement à « acheter et garder ».
6. [utile] Fiscalité absente du brief.
   - Chaque vente contre euros est une cession imposable (art. 150 VH bis CGI, formulaire 2086, une ligne par cession avec la valeur globale du portefeuille à cette date). Les échanges crypto contre crypto, stablecoins compris, sont neutres (de mémoire).
   - Une grille sur BTC/EUR produit donc des centaines de lignes par an. Le choix de la paire (EUR ou USDC) change tout pour l'utilisateur.
   - Taux : 31,4 % annoncé pour 2026 (CSG portée de 9,2 à 10,6 % par la LFSS 2026). Texte officiel non lu, application aux cessions 2025 contestée selon les sources.
   - Compte ouvert auprès d'une entité étrangère (Bybit EU en Autriche, Kraken en Irlande) : déclaration 3916-bis (de mémoire).
7. [détail] Prix concurrents, « estimation » du brief : vérifiés sur les sites des éditeurs.
   - 3Commas : Starter 20 $/mois (15 $ en annuel), Pro 50 $ (38 $), Expert 140 $ (105 $). Compte démo dans toutes les formules ; pas de formule gratuite affichée, seulement un essai.
   - Bitsgap : Basic 29 $ (23 $ en annuel), Advanced 69 $ (55 $), Pro 149 $ (119 $). Formule gratuite avec 20 bots en démo. Test sur historique de 30, 180 ou 365 jours selon la formule payante.
   - Cryptohopper : non vérifié (page inaccessible).
   - La phrase du cadrage « 3Commas a une offre gratuite » est à corriger en « un essai gratuit et un compte démo ».

## Ce que le produit fait produire à l'utilisateur
Sans objet en mode brief.

## Ce qui manque
- Indispensable avant validation :
  - la qualification juridique écrite par un avocat ;
  - la liste des plateformes visées, limitée aux PSCA autorisés ;
  - la définition exacte du « DCA » ;
  - le traitement fiscal des ordres générés.
- Utile plus tard :
  - obligation d'adéquation si le service était agréé (art. 81 MiCA, de mémoire : évaluation des connaissances et de la capacité à supporter les pertes, refus si inadapté). Elle exclut par construction une partie des débutants visés.
  - acquisition : les « robots de trading » sont un thème récurrent des mises en garde de l'AMF contre les arnaques (de mémoire), ce qui pèsera sur la publicité et la confiance.
- Hors sujet : levier, copy trading, mobile (déjà exclus, à raison).

## Marché et prix
- Gratuit et agréé : bots grille et DCA natifs de Bybit EU ; achats récurrents des plateformes.
- Payant, multi-plateformes : 3Commas à partir de 15 à 20 $, Bitsgap à partir de 23 à 29 $ avec formule gratuite en démo.
- Pionex : je n'ai pas pu établir sa disponibilité en France. La liste blanche de l'AMF contient « Pionew Ireland Limited » (site webot.com/eu, passeport irlandais, 4 services, pas de gestion de portefeuille) ; lien avec Pionex non confirmé.
- Effet de la règle : depuis le 2 juillet 2026, 31 acteurs autorisés en France et 283 dans l'UE (communiqué AMF du 6 juillet 2026). Le marché s'est concentré sur des plateformes qui intègrent leurs propres bots.
- À 15 €, le Pro est au prix de l'entrée de gamme 3Commas, avec moins de fonctions et un risque réglementaire que 3Commas n'a pas pris (il laisse le client décider).

## Mieux à faire
1. **Suivi et fiscalité des bots dans Journal Crypto** (idée 2 du brief, recentrée).
   - Pour qui : le particulier qui fait déjà tourner les bots natifs de Bybit EU ou Kraken. Lecture seule, aucun ordre, donc aucun service sur crypto-actifs.
   - Ce qui change : résultat net par bot, frais déduits, face à « garder », et préparation des lignes du 2086.
   - Pourquoi il paierait : la douleur est certaine et datée (déclaration chaque printemps, centaines de cessions). Concurrent direct : Waltio, dont je n'ai pas pu relever les prix.
   - Test : relever la grille Waltio et vérifier sur un export réel de bot grille que ses outils traitent mal ou cher ce cas. Abandon si Waltio le couvre correctement dans sa formule gratuite ou d'entrée.
2. **Simulateur sur cours passés** (idée 1 du brief), seulement comme outil gratuit d'acquisition pour Journal Crypto, pas comme SaaS payant.
   - Bitsgap offre déjà la démo gratuite et le test sur historique en payant ; 3Commas un compte démo. Rien n'indique qu'un débutant paie pour simuler.
   - Test : page d'accueil avec prix affiché. Abandon du payant si moins de 1 à 2 % des visiteurs cliquent sur le prix.
3. **Arrêter** le produit à ordres réels. C'est la piste par défaut tant qu'un avocat n'a pas écrit que le choix automatique du bot échappe à la gestion de portefeuille, ce que je juge improbable.

## Non vérifié
- Texte intégral du Q&A ESMA de 2012 et du Supervisory Briefing 2023 : connus par leurs résumés et par le renvoi du Q&A 2463, PDF non lisible.
- Statut réglementaire de 3Commas, Bitsgap et Cryptohopper dans l'UE.
- Sanction pénale de l'exercice sans agrément : article du Code monétaire et financier non retrouvé.
- Capital minimal PSCA pour la gestion de portefeuille (50 000 €, annexe IV MiCA, de mémoire) et art. 81 MiCA.
- Prix Cryptohopper et Waltio ; disponibilité de Pionex en France ; maintien actuel des bots Bybit EU (source : lancement 2025) ; présence de Kraken sur la liste blanche de l'AMF (licence irlandaise de juin 2025 confirmée par Kraken).
- Taux de 31,4 % et son application aux cessions 2025 ; neutralité crypto-crypto ; 3916-bis.
- Relève d'un juriste : qualification du service (gestion, conseil, réception-transmission d'ordres), y compris pour un mode où le client valide chaque bascule.

## Sources
- ESMA Q&A 2463, copy trading sous MiCA : https://www.esma.europa.eu/publications-data/questions-answers/2463
- ESMA Q&A 2882, périmètre du conseil : https://www.esma.europa.eu/publications-data/questions-answers/2882
- ESMA, Supervisory Briefing on Copy Trading (2023) : https://www.esma.europa.eu/sites/default/files/2023-03/ESMA35-42-1428_Supervisory_Briefing_on_Copy_Trading.pdf
- ESMA/2012/382 (Q&A exécution automatique de signaux) : https://www.esma.europa.eu/sites/default/files/library/2015/11/2012-382.pdf
- AMF, conseil sur crypto-actifs et CIF : https://www.amf-france.org/en/news-publications/news/advice-crypto-assets-amf-updates-its-doctrine-relation-fias
- AMF, communiqué du 6 juillet 2026, fin de la transition : https://www.amf-france.org/fr/actualites-publications/communiques/communiques-de-lamf/crypto-actifs-la-fin-de-la-periode-de-transition-entre-la-loi-pacte-et-le-reglement-europeen-mica
- AMF, rappel de l'échéance du 1er juillet 2026 : https://www.amf-france.org/fr/actualites-publications/actualites/lamf-rappelle-que-la-periode-transitoire-pour-les-psan-pour-continuer-de-fournir-des-services-sur
- AMF, liste blanche, Pionew Ireland Limited : https://www.amf-france.org/fr/espace-epargnants/proteger-son-epargne/listes-blanches/psca/pionew-ireland-limited
- Binance en France : https://fr.euronews.com/2026/06/25/binance-suspend-ses-services-crypto-dans-lue-faute-dagrement-mica ; https://journalducoin.com/economie/crypto-en-france-trois-mois-apres-la-fin-des-psan-ce-que-mica-a-change-pour-vous/ ; https://crypto.news/binance-users-in-france-lose-trading-access-after-mica-deadline/ ; https://cryptobriefing.com/binance-france-close-accounts-fees-november/
- Bybit EU, licence et bots : https://cointelegraph.com/news/bybit-secures-mica-license-establishes-eu-hq-in-vienna ; https://www.cointribune.com/en/bybit-eu-introduces-ai-powered-trading-bots-to-help-millions-across-europe-trade-and-invest-with-confidence/
- Kraken, licence MiCA : https://blog.kraken.com/news/mica-license-central-bank-of-ireland
- 3Commas, tarifs : https://3commas.io/pricing
- Bitsgap, tarifs : https://bitsgap.com/pricing
- Fiscalité 2026 : https://www.moneyvox.fr/impot/actualites/108257/impots-2026-une-hausse-de-la-csg-retroactive-qui-va-alourdir-la-revente-de-vos-cryptos

# Expert trading automatisé de crypto-actifs (particuliers débutants, France) — bots-trading — mode note — 2026-12-09

Note rendue à partir de mon rapport du 2026-12-09 (`/home/user/ajc_11/apps/bots-trading/docs/expert.md`, avis : À ABANDONNER OU REPOSITIONNER) et du brief (`/home/user/ajc_11/apps/bots-trading/docs/brief.md`, statut brouillon). L'idée notée est celle du brief : ordres réels et choix automatique du bot, Pro à 15 € par mois. Un seul chiffre a été cherché en plus, pour le premier critère.

## Note de l'idée

| Critère | Note | Chiffres vérifiés | Source |
|---|---|---|---|
| Le problème est réel et fréquent | 2/5 | La population existe : environ 12 % des adultes détiennent des crypto-actifs (étude AMF de juin 2026, plus de 9 000 répondants ; lu dans un résumé de presse, étude non ouverte). Le problème précis (« un débutant perd parce qu'il n'a qu'un bot ») ne repose sur aucune mesure : 1 seule source, une vidéo de formateur que le brief dit non vérifiée. Sur les 3 bots du brief, 1 (achats réguliers) n'a pas de « marché où il gagne ». | https://www.moneyvox.fr/banque/actualites/111535/crypto-actifs-un-francais-sur-cinq-en-detient-ou-en-a-detenu-selon-amf ; brief, section « Problème » |
| Quelqu'un paierait pour ça | 2/5 | Des gens paient pour des bots : 3Commas à partir de 20 $/mois (15 $ en annuel), Bitsgap à partir de 29 $ (23 $ en annuel). Mais ces clients règlent eux-mêmes leur bot, ce ne sont pas des débutants. Le Pro à 15 € est au prix d'entrée de 3Commas, avec moins de fonctions. | https://3commas.io/pricing ; https://bitsgap.com/pricing |
| Peu d'alternatives gratuites | 1/5 | 0 € d'abonnement pour les bots grille et DCA natifs de Bybit EU (depuis le 24 septembre 2025). Bitsgap : formule gratuite avec 20 bots en démo. 3Commas : compte démo dans toutes les formules. 2 des 3 bots du brief sont donc gratuits sur une plateforme agréée. | https://www.cointribune.com/en/bybit-eu-introduces-ai-powered-trading-bots-to-help-millions-across-europe-trade-and-invest-with-confidence/ ; https://bitsgap.com/pricing |
| Simple à construire | 1/5 | 3 bots, connexion à au moins 3 plateformes par les clés des utilisateurs, flux de cours, paiement et comptes. La reconnaissance de l'état du marché (hypothèse 2) n'est pas résolue. L'usine dispose de 0 compte de plateforme et de 0 euro réel : la barrière ne prouverait qu'une simulation. | brief, sections « Première version », « Hypothèses à risque », « Besoins techniques » |
| Peu de risque légal ou réglementaire | 1/5 | L'exécution automatique sans action du client relève de la gestion de portefeuille selon la doctrine ESMA (Q&A 2463, 7 avril 2025, renvoi à la doctrine MiFID). Agrément PSCA exigé, sans régime transitoire depuis le 2 juillet 2026 ; 31 acteurs autorisés en France. Binance, citée dans le brief, ne sert plus les résidents français depuis le 1er juillet 2026. | https://www.esma.europa.eu/publications-data/questions-answers/2463 ; https://www.amf-france.org/fr/actualites-publications/communiques/communiques-de-lamf/crypto-actifs-la-fin-de-la-periode-de-transition-entre-la-loi-pacte-et-le-reglement-europeen-mica |

Total : 7/25. Ce qui pèse le plus : le risque réglementaire, parce que la seule chose que le produit ajoute au marché gratuit (l'outil active lui-même le bot) est exactement ce qui le fait basculer dans un service soumis à agrément.

## Non vérifié
- La note du premier critère est la moins bien fondée : aucun chiffre ne mesure combien de débutants utilisent des bots ni combien y perdent. Dix entretiens avec des utilisateurs des bots natifs de Bybit EU ou Kraken la trancheraient.
- Le chiffre de 12 % de détenteurs vient d'un résumé de presse, l'étude AMF elle-même n'a pas été ouverte. Le baromètre Adan 2026 donnerait 11 % (titre de Cryptoast, non ouvert).
- Maintien actuel des bots gratuits de Bybit EU : la source date du lancement en 2025.
- Qualification juridique du service : mon analyse s'appuie sur des résumés de la doctrine ESMA, pas sur le texte intégral du Q&A de 2012 ni du Supervisory Briefing de 2023. Elle relève d'un avocat en droit financier. L'AMF n'a pas de position publiée sur les bots à ma connaissance.
- Prix Cryptohopper et Waltio, disponibilité de Pionex en France : toujours non relevés ; ils ne changent aucune note.

## Sources
- AMF, étude sur la détention de crypto-actifs (via MoneyVox) : https://www.moneyvox.fr/banque/actualites/111535/crypto-actifs-un-francais-sur-cinq-en-detient-ou-en-a-detenu-selon-amf
- Baromètre Adan 2026 (via Cryptoast) : https://cryptoast.fr/11-francais-detiennent-cryptomonnaies/
- 3Commas, tarifs : https://3commas.io/pricing
- Bitsgap, tarifs : https://bitsgap.com/pricing
- Bybit EU, bots : https://www.cointribune.com/en/bybit-eu-introduces-ai-powered-trading-bots-to-help-millions-across-europe-trade-and-invest-with-confidence/
- ESMA Q&A 2463 : https://www.esma.europa.eu/publications-data/questions-answers/2463
- AMF, communiqué du 6 juillet 2026 : https://www.amf-france.org/fr/actualites-publications/communiques/communiques-de-lamf/crypto-actifs-la-fin-de-la-periode-de-transition-entre-la-loi-pacte-et-le-reglement-europeen-mica
- Binance en France : https://fr.euronews.com/2026/06/25/binance-suspend-ses-services-crypto-dans-lue-faute-dagrement-mica
