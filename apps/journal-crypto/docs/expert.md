# Expert trading crypto des particuliers débutants (France) — journal-crypto — mode app — 8 décembre 2026
Avis : À REPRENDRE

## Verdict
Le client existe : un débutant qui ne sait pas s'il gagne a bien ce problème, et un journal manuel centré sur l'erreur commise est le bon outil. Tel quel, un praticien ne s'y fierait pas : la page d'accueil promet un « vrai résultat » alors que le calcul ignore les frais, et le champ « Sens : Achat / Vente » fait inverser le signe à un débutant qui ne trade qu'au comptant. Les deux se corrigent sans grossir le produit (un champ facultatif, deux libellés) ; le reste du calcul et le positionnement réglementaire sont justes.

## Erreurs métier

1. **[indispensable] « Votre vrai résultat » est faux tant que les frais sont ignorés.**
   - Où : `src/app/page.tsx` (bénéfices « Votre vrai résultat, sans tableur » et « Un bilan honnête », H1 « Savez-vous vraiment si vous gagnez en crypto ? ») ; calcul dans `src/features/trades/repo.ts`.
   - Pourquoi : sur de petits montants, les frais décident du signe. Un achat de 200 € revendu 1 % plus haut s'affiche `+2,00`. À 0,40 % par ordre, les frais d'aller-retour sont de 1,60 € ; à 0,60 %, de 2,40 €, et le trade « gagnant » est perdant. Le taux de réussite et le gain moyen sont donc surestimés, précisément pour la cible (petit capital, ordres au marché).
   - La limite est bien dite plus bas dans la page et dans le bilan, mais le titre promet l'inverse.
   - Correction recommandée : un champ facultatif « Frais payés (facultatif) » sur le trade, soustrait du résultat. La mention du bilan devient « Montants supposés dans une même monnaie, frais déduits quand vous les avez saisis. »
   - À défaut, réécrire le bénéfice mot pour mot : titre « Votre résultat brut, sans tableur » ; texte « Vous saisissez la paire, le sens, les prix et la quantité. Le gain ou la perte est calculé pour vous, avant frais. »
   - Source : les grilles de frais au comptant des plateformes accessibles en France vont d'environ 0,1 % à plus de 1 % par ordre selon les comparatifs consultés, qui divergent entre eux ; grilles officielles non vérifiées (voir « Non vérifié »).

2. **[indispensable] « Sens : Achat / Vente » fait saisir une revente au comptant comme une vente à découvert.**
   - Où : `src/features/trades/TradeForm.tsx` (options « Achat », « Vente »), liste de `src/app/app/page.tsx`.
   - Pourquoi : le formulaire ne dit nulle part que « Vente » signifie vente à découvert ; seule la page d'accueil le dit. Un débutant au comptant qui vient de revendre ses BTC choisit « Vente » : le calcul devient entrée − sortie et son gain s'affiche en perte.
   - Le risque est d'autant plus fort que la vente à découvert est marginale pour cette cible (voir point 4).
   - Correction mot pour mot : libellé du champ « Sens de la position » ; options « Achat puis revente (long) » et « Vente à découvert (short) » ; dans la liste, « Long » et « Short ».
   - Source : usage du métier, pas de texte.

3. **[utile] « Sans effet de levier » est mal dit, et la « Quantité » n'est pas définie.**
   - Où : `src/app/cgu/page.tsx` (art. 1 bis), `src/app/page.tsx` (limites), champ « Quantité » de `TradeForm.tsx`.
   - Pourquoi : le levier ne change pas la formule (sortie − entrée) × quantité si la quantité est la taille totale de la position. Ce qui manque avec un levier, ce sont le financement (funding), les frais calculés sur le notionnel et la liquidation. Un débutant qui saisit sa marge au lieu de la taille de la position obtient un résultat divisé par son levier.
   - Corrections mot pour mot :
     - aide sous « Quantité » : « Nombre d'unités achetées ou vendues (taille totale de la position, levier compris). »
     - limite de la page d'accueil : « Il ne compte ni les frais ni les coûts de financement des positions à effet de levier, et ne fait pas votre déclaration fiscale. »
     - CGU, art. 1 bis : « …sans frais, sans coût de financement ni liquidation des positions à effet de levier, et sans conversion entre devises. »

4. **[utile] La vente à découvert est mise en avant alors qu'elle est devenue très encadrée pour un particulier en France.**
   - Où : `src/app/page.tsx` (« à l'achat comme à la vente à découvert »).
   - Pourquoi : le 3 décembre 2026, l'AMF a publié la modification de sa décision de 2019 sur les CFD, qui couvre désormais les contrats perpétuels sur crypto-actifs « quelle que soit leur dénomination commerciale ». Pour les non-professionnels : limites de levier et marge initiale, clôture automatique, pas de solde négatif, interdiction des avantages incitatifs, avertissement obligatoire. Elle s'applique dès sa publication.
   - D'après la presse spécialisée, le levier est de ×2 par défaut et de ×10 sous conditions, et une autorisation MiFID est nécessaire en plus de l'agrément MiCA. L'AMF tient aussi une liste noire des sites de dérivés crypto non autorisés.
   - L'app n'est pas visée, puisqu'elle ne commercialise rien. Mais présenter le short comme un cas normal du débutant est décalé.
   - Correction mot pour mot du bénéfice : « Le gain ou la perte est calculé pour vous. Les positions vendeuses sont prises en charge. »
   - Source : AMF, actualité du 3 décembre 2026 ; Cryptoast, 4 décembre 2026.

5. **[utile] « Ce que vos erreurs vous coûtent » affirme une causalité que le calcul ne démontre pas.**
   - Où : titre du tableau dans `src/app/app/bilan/page.tsx` ; `src/app/page.tsx` (« le bilan additionne ce que chacune vous a coûté »).
   - Pourquoi : le tableau additionne le résultat des trades étiquetés. Il contient la ligne « Sans erreur notée » et peut afficher un total positif sous « Émotion ». L'erreur étant notée après coup, résultat connu, les trades perdants sont sur-étiquetés.
   - Corrections mot pour mot :
     - titre du tableau : « Résultat de vos trades, par erreur notée » ;
     - page d'accueil : « …vous notez l'erreur commise, le bilan additionne le résultat des trades où vous l'avez notée. »

6. **[utile] L'arrondi au centime rend faux les trades cotés en crypto.**
   - Où : `docs/spec.md` (règles de calcul), `repo.ts`.
   - Pourquoi : sur ETH/BTC, un gain de 0,004 BTC, soit plusieurs centaines d'euros, s'affiche `0,00` et compte comme neutre. L'hypothèse « même monnaie » n'est dite que sur le bilan et la page d'accueil, pas au moment de la saisie.
   - Correction mot pour mot, aide sous « Paire » : « Paire cotée en euro, en dollar ou en stablecoin (par exemple BTC/EUR). Gardez la même monnaie pour tous vos trades. »

7. **[utile] La liste d'erreurs omet les plus fréquentes chez le débutant.**
   - Où : `src/features/trades/input.ts` (`MISTAKES`).
   - Pourquoi : il manque « sortie trop tôt » (couper ses gains trop vite, pendant de « sortie trop tardive »), « pas de stop ou stop déplacé », et l'entrée par peur de rater le mouvement (FOMO). « Émotion » est trop large pour être exploitable.
   - Correction proposée, liste fermée de 7 : Aucune ; Pas de plan ; Entrée par peur de rater le mouvement (FOMO) ; Position trop grosse ; Pas de stop, ou stop déplacé ; Sortie trop tôt ; Sortie trop tardive ; Trade de revanche après une perte.
   - Source : usage du métier ; l'effet de disposition est documenté en finance comportementale (cité de mémoire).

8. **[détail] « Date » est ambigu.** Où : `TradeForm.tsx`. Un trade a une date d'entrée et une date de sortie, et l'app ne note que des trades clôturés. Libellé : « Date de clôture ».

9. **[détail] L'exemple « BTC/USDT » est daté pour un utilisateur français.** Où : placeholder de `TradeForm.tsx`. Les plateformes autorisées dans l'Union ont retiré l'USDT pour leurs clients européens (cité de mémoire, non revérifié), et Binance a suspendu le trading en France depuis le 1er juillet 2026 faute d'autorisation MiCA (presse spécialisée). Mettre « BTC/EUR ».

10. **[détail] Le prix doit être affiché toutes taxes comprises.** Où : `src/legal/config.ts` (`price: "5 € par mois"`), `src/app/page.tsx`. Écrire « 5 € TTC par mois », ou la mention de franchise de TVA. Règle d'affichage des prix au consommateur citée de mémoire, à confirmer par le juriste.

Ce qui est juste : la formule long/short hors frais, le décimal exact, le taux de réussite avec les trades neutres au dénominateur, la limite gratuite comptée sur les trades existants, l'avertissement de pied de page et l'article 1 bis des CGU (ni relevé, ni document fiscal, ni conseil).

## Ce que le produit fait produire à l'utilisateur
Le bilan tient en cinq chiffres et un tableau par erreur.

- **Lisibilité.** Un praticien le lit sans effort, mais y cherche d'abord le rapport gain moyen / perte moyenne, car un taux de réussite seul trompe : 67 % de réussite avec un gain moyen de +5 et une perte moyenne de −20 est perdant. Les deux moyennes sont affichées ; ajouter la ligne « Rapport gain/perte » (gain moyen ÷ perte moyenne) suffit, sans autre fonction.
- **Fiabilité.** Tant que les frais ne sont pas déduits, le « Résultat total » ne peut pas être rapproché du solde de la plateforme. C'est le premier contrôle que fera l'utilisateur, et l'écart le fera douter de l'outil.
- **Fiscalité.** Le résultat affiché n'est pas une plus-value imposable. En France, seules les cessions contre monnaie ayant cours légal (ou l'achat d'un bien ou service) sont imposées, pas les échanges entre crypto-actifs, stablecoins compris (CGI, art. 150 VH bis, cité de mémoire). La plus-value se calcule sur le portefeuille global, pas trade par trade. Le taux est de 31,4 % depuis le 1er janvier 2026 (12,8 % d'impôt, 18,6 % de prélèvements sociaux) selon Légifiscal.
- **Question à ajouter à la FAQ**, mot pour mot : « Puis-je m'en servir pour mes impôts ? — Non. Le résultat d'un trade n'est pas la plus-value imposable : celle-ci se calcule sur l'ensemble de votre portefeuille, lors des ventes contre des euros. Utilisez un outil de déclaration ou un professionnel. »

## Ce qui manque
**Indispensable avant de montrer à un client**
- Le champ « Frais payés » facultatif, ou le retrait de « vrai résultat » (erreur 1).
- Les libellés long / short (erreur 2).

**Utile plus tard**
- L'aide sous « Quantité » et sous « Paire », le rapport gain/perte, la liste d'erreurs révisée, la question fiscale en FAQ.
- Un champ « Stop prévu », pour exprimer le résultat en multiples du risque (R) : c'est la mesure standard d'un journal, mais elle peut attendre.

**Hors sujet, à ne pas ajouter**
- Calcul fiscal, cours en direct, connexion aux plateformes.
- Tout lien d'affiliation ou toute recommandation de plateforme : cela ferait basculer l'app dans la promotion de services sur crypto-actifs, encadrée par la loi du 9 juin 2023 sur l'influence commerciale et par la doctrine publicitaire de l'AMF (cité de mémoire, à confirmer par un juriste).

Remarque hors périmètre : `docs/lancement/legal.md` décrit comme absentes des pages légales, un export et une suppression de compte que l'app semble désormais contenir ; ce document est à réaligner.

## Marché et prix

| Outil | Gratuit | Payant | Source |
|---|---|---|---|
| Stonk Journal | Saisie manuelle illimitée, sans plafond, frais par trade saisissables | Pro 10 $/mois (import CSV, IA) | page de l'éditeur |
| Madlytics | Jusqu'à 25 trades | 10 $/mois | Capterra, pas l'éditeur |
| TradeZella | — | Essential 35 $, Pro 59 $, Ultra 99 $ par mois (depuis le 14 juillet 2026) | blog et aide de l'éditeur, via les résultats de recherche |
| Edgewonk | Pas d'offre gratuite affichée | 197 $/an ou 35 $/mois, hors TVA | page de l'éditeur |
| Tradervue | Offre gratuite évoquée, non détaillée | Silver 29,95 $, Gold 49,95 $ par mois ; crypto non listée | page de l'éditeur |
| TraderSync | Essai de 7 jours | 29,95 $, 49,95 $, 79,95 $ par mois | sites tiers (page officielle inaccessible) |
| CoinMarketMan | Offre gratuite de base | 42 à 70 $/mois selon les annuaires | sources contradictoires |

- La fourchette du brief (« 20 à 50 $ ») est dépassée : comptez 30 à 99 $ par mois pour les journaux établis.
- À 5 € par mois, le prix est cohérent face à ces outils. Le concurrent réel est cependant Stonk Journal : gratuit et sans plafond pour la même saisie manuelle, frais compris. Ce qui distingue Journal Crypto est le français, la cible débutant et le bilan par erreur ; la limite de 20 trades est donc plus sévère que le marché gratuit. L'hypothèse à risque n° 2 du brief en sort aggravée, pas tranchée.
- Effet des règles sur la cible :
  - Depuis le 1er juillet 2026, seuls les prestataires autorisés MiCA peuvent servir les clients français (AMF, 27 juillet 2026).
  - Binance a suspendu le trading en France (presse).
  - Les contrats perpétuels relèvent du régime des CFD depuis le 3 décembre 2026.
  - Conséquence : le débutant français « dans les clous » fait du comptant en euro ou en USDC sur une plateforme européenne. L'app doit être écrite d'abord pour lui (erreurs 2, 4 et 9).
- Statut de l'app : elle ne fournit ni service sur crypto-actifs ni recommandation personnalisée. Le « conseil en crypto-actifs » de MiCA (art. 3, § 1, point 24, cité de mémoire) vise des recommandations personnalisées portant sur des transactions, ce qu'un bilan de ses propres trades n'est pas. À faire confirmer par un juriste, en particulier si un rappel par e-mail ou un commentaire automatique du bilan est ajouté.

## Non vérifié
- Grilles de frais officielles des plateformes (Kraken, Coinbase, Bitpanda, Bitvavo) : les comparatifs se contredisent ; seul l'ordre de grandeur est retenu.
- Prix de TraderSync (page officielle inaccessible), de CoinMarketMan et de Madlytics (annuaires tiers) ; contenu de l'offre gratuite de Tradervue.
- Texte de la décision AMF modifiée le 19 novembre 2026 : seule l'actualité AMF a été lue ; les plafonds ×2 et ×10 et l'exigence MiFID viennent de la presse.
- Situation de Binance en France : presse spécialisée seulement, registre AMF non consulté.
- Retrait de l'USDT des plateformes européennes : cité de mémoire.
- CGI, art. 150 VH bis (fait générateur, calcul global, seuil de 305 €) : cité de mémoire, Légifrance non relu. La loi n° 2026-534 du 25 juin 2026 a retouché ce régime (terme « crypto-actifs », nouvel article 150 VH ter) ; la portée exacte n'a pas été vérifiée. Le taux de 31,4 % vient de Légifiscal, pas du texte de la LFSS.
- Existence d'un suivi gratuit des gains et pertes intégré aux plateformes : non vérifié.
- Relèvent d'un juriste : la frontière avec le conseil en crypto-actifs, toute communication ou affiliation mentionnant une plateforme, l'affichage TTC, le droit de rétractation, la responsabilité et les autres champs `[À COMPLÉTER]` de `src/legal/config.ts`.

## Sources
- AMF, « L'Autorité des marchés financiers ajuste sa mesure d'intervention sur les CFD… », 3 décembre 2026 : https://www.amf-france.org/fr/actualites-publications/actualites/lautorite-des-marches-financiers-ajuste-sa-mesure-dintervention-sur-les-cfd-pour-clarifier-son
- Cryptoast, « Contrats perpétuels crypto : l'AMF précise les règles applicables aux particuliers », 4 décembre 2026 : https://cryptoast.fr/amf-contrats-perpetuels-crypto-levier-france/
- AMF, « Entrée en application du règlement européen MiCA : quelles conséquences pour les détenteurs de cryptos », 27 juillet 2026 : https://www.amf-france.org/fr/espace-epargnants/actualites-mises-en-garde/entree-en-application-du-reglement-europeen-mica-quelles-consequences-pour-les-detenteurs-de-cryptos
- AMF, fin de la période de transition loi Pacte / MiCA : https://www.amf-france.org/fr/actualites-publications/communiques/communiques-de-lamf/crypto-actifs-la-fin-de-la-periode-de-transition-entre-la-loi-pacte-et-le-reglement-europeen-mica
- Binance en France après le 1er juillet 2026 : https://crypto.news/binance-users-in-france-lose-trading-access-after-mica-deadline/
- Légifiscal, flat tax 2026 : https://www.legifiscal.fr/reperes-fiscaux/flat-tax-pfu-champ-application-taux-applicables-2026.html
- Loi n° 2026-534 du 25 juin 2026 (Légifrance) : https://www.legifrance.gouv.fr/jorf/article_jo/JORFARTI000054310089
- CMS, « Loi fraudes : plusieurs mesures concernent les crypto-actifs » : https://cms.law/fr/fra/legal-updates/loi-fraudes-plusieurs-mesures-concernent-les-crypto-actifs
- TradeZella, prix : https://www.tradezella.com/blog/tradezella-pricing et https://help.tradezella.com/en/articles/8911582-our-pricing
- Edgewonk, prix : https://edgewonk.com/pricing
- Tradervue, prix : https://www.tradervue.com/site/pricing
- TraderSync, prix (tiers) : https://daytradingtoolkit.com/trading-tools-tutorials/tradersync-pricing-explained
- Stonk Journal, journal crypto : https://stonkjournal.com/markets/crypto-trading-journal
- Madlytics (Capterra) : https://www.capterra.com/p/10045415/Madlytics/
- CoinMarketMan (annuaires) : https://nexusfi.com/d/journals/coinmarketman/ et https://www.sourceforge.net/software/product/Coin-Market-Manager
- Frais Kraken : https://support.kraken.com/hc/fr/articles/360030303832-Aper%C3%A7u-des-frais-sur-Kraken (trouvée, non lue) ; comparatif : https://cryptoast.fr/?p=108634
