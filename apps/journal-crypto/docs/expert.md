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

---

# Expert trading crypto des particuliers débutants (France) — journal-crypto — mode app (second passage) — 8 décembre 2026
Avis : SOLIDE

## Verdict
Oui, un débutant français peut s'en servir tel quel : les deux erreurs indispensables du premier passage sont corrigées, et le calcul est juste, frais compris. La révision n'a introduit aucune erreur de métier ; il reste deux formulations à préciser (l'aide des frais, la lecture du rapport gain/perte) et trois détails de texte. Rien d'indispensable ne s'oppose à montrer l'outil à de vrais débutants ; l'ouverture au public reste bloquée par les champs légaux à compléter, ce qui est voulu.

Jugement rendu sur lecture du code et des textes ; je n'ai pas fait tourner l'application.

## Points retenus : état

| Point du premier rapport | État | Où |
|---|---|---|
| 1. Frais déduits du résultat (indispensable) | Corrigé | `repo.ts`, `TradeForm.tsx`, `input.ts`, accueil, bilan |
| 2. Libellés long / short (indispensable) | Corrigé | `TradeForm.tsx`, liste de `/app` |
| 3. Aide « Quantité », levier, CGU art. 1 bis | Corrigé | `TradeForm.tsx`, accueil, `/cgu` |
| 4. Vente à découvert moins mise en avant | Corrigé | accueil, premier bénéfice |
| 5. Titre du tableau par erreur | Corrigé | `/app/bilan`, accueil |
| 6. Aide « Paire », même monnaie | Corrigé | `TradeForm.tsx` |
| 8. « Date de clôture » | Corrigé | `TradeForm.tsx` |
| 9. Exemple `BTC/EUR` | Corrigé | `TradeForm.tsx` |
| Rapport gain/perte | Ajouté, calcul juste | `repo.ts`, `/app/bilan` |
| Question fiscale en FAQ | Ajoutée, sans article ni taux, exacte | accueil |
| `docs/lancement/legal.md` | Réaligné, une phrase périmée (détail 5) | — |

Compléments :
- « Vrai résultat » et « ce que chacune vous a coûté » ont disparu de la page d'accueil.
- L'article 1 bis des conditions cite les frais et la version des conditions a changé (`2026-12` devient `2026-12.2`).
- La politique de confidentialité cite les frais parmi les données traitées.
- Un trade modifié sans frais rouvre avec un champ vide, pas « 0 ».

**Calculs refaits à la main sur la formule de `repo.ts`**
- Long avec frais : 2 unités, 100 → 101, frais 2,40. (101 − 100) × 2 − 2,40 = −0,40. Trade perdant, taux de réussite 0 %. Conforme.
- Short avec frais : 0,5 unité, entrée 2 000, sortie 1 900, frais 3. (2 000 − 1 900) × 0,5 − 3 = +47,00. Conforme.
- Short perdant : 2 unités, 100 → 110, sans frais. (100 − 110) × 2 = −20,00. Conforme.
- Rapport gain/perte : résultats +20, −10, +30. Gain moyen +25,00, perte moyenne −10,00, rapport 25 ÷ 10 = 2,50. Conforme.
- Rapport avec frais : un trade à +9,00 et un à −0,40 donnent 9,00 ÷ 0,40 = 22,50. Conforme.
- Sans trade gagnant ou sans trade perdant : « — », aucune division par zéro.

## Erreurs métier

Aucune erreur indispensable.

1. **[utile] L'aide des frais ne dit pas qu'il faut additionner l'achat et la revente.**
   - Où : `src/features/trades/TradeForm.tsx`, aide sous « Frais payés (facultatif) ».
   - Pourquoi : la spec précise que les frais couvrent l'ouverture et la clôture, mais l'écran dit seulement « Total des frais de ce trade ». Un débutant recopie les frais du dernier ordre, celui de la revente, et déduit la moitié de ce qu'il a payé. Le résultat reste alors surestimé, ce que la révision voulait corriger.
   - Second cas non traité : selon la plateforme et l'ordre, les frais peuvent être prélevés dans la crypto reçue plutôt que dans la monnaie des prix (usage du métier, non confirmé sur les pages officielles, voir « Non vérifié »).
   - Correction mot pour mot : « Total des frais de ce trade, achat et revente additionnés, dans la même monnaie que les prix. Laissez vide si vous ne les connaissez pas. »

2. **[utile] « Rapport gain/perte » est affiché sans dire ce qu'il mesure.**
   - Où : `src/app/app/bilan/page.tsx`.
   - Pourquoi : le chiffre est juste et c'est la définition usuelle (gain moyen ÷ perte moyenne). Mais un débutant le lit comme « total des gains ÷ total des pertes », ou croit qu'un rapport supérieur à 1 signifie qu'il gagne. Avec un rapport de 2,50 et 20 % de réussite, il perd.
   - Correction mot pour mot, phrase sous les chiffres : « Rapport gain/perte : gain moyen divisé par perte moyenne. À lire avec le taux de réussite : un rapport élevé ne suffit pas si peu de trades sont gagnants. »
   - Cette phrase décrit un calcul, elle ne recommande rien : elle reste hors du conseil.
   - Source : usage du métier.

3. **[détail] « Quatre chiffres » est périmé.**
   - Où : `src/app/page.tsx`, bénéfice « Un bilan honnête ».
   - Pourquoi : le bilan affiche désormais aussi le rapport gain/perte.
   - Correction mot pour mot : « Résultat total, taux de réussite, gain moyen, perte moyenne et rapport entre les deux. Calculés sur vos trades à vous. »

4. **[détail] « Gain moyen » et « Perte moyenne » affichent `0,00` quand il n'y a aucun trade gagnant ou perdant.**
   - Où : `/app/bilan`, calcul dans `repo.ts`.
   - Pourquoi : dans le même cas, le rapport affiche « — ». Une perte moyenne de `0,00` se lit comme « mes pertes sont nulles », alors qu'il n'y en a pas.
   - Correction : afficher « — » pour une moyenne sans trade.

5. **[détail] Deux restes de l'ancienne rédaction.**
   - `src/features/trades/input.ts` : le message « Choisissez achat ou vente. » garde l'ancien vocabulaire. Il n'apparaît que sur une requête forgée. Correction : « Choisissez le sens de la position. »
   - `docs/lancement/legal.md`, dernière phrase : « Cette révision s'applique quand la spec révisée est validée et construite. » Elle est construite ; phrase à retirer.

Ce qui est juste : la formule long et short frais déduits, le classement gagnant ou perdant après frais, l'arrondi au centime cohérent entre liste et bilan, le rapport recalculable à partir des moyennes affichées, les frais négatifs refusés, la limite « coûts de financement et liquidation », la réponse fiscale, l'avertissement de pied de page.

## Ce que le produit fait produire à l'utilisateur
Le bilan tient en six chiffres et un tableau par erreur notée. Un praticien le lit sans effort et y trouve ce qu'il cherche d'abord : le rapport gain/perte à côté du taux de réussite.

- **Rapprochement avec la plateforme.** Le « Résultat total » peut maintenant être comparé au solde, à condition que les frais soient saisis en entier (erreur 1).
- **Mélange brut et net.** La mention « frais déduits quand vous les avez saisis » est honnête. Mais ni la liste ni le bilan ne montrent quels trades ont des frais : un bilan peut mêler des résultats bruts et nets sans que l'utilisateur le voie. Utile plus tard : afficher dans le bilan « Frais saisis sur N trades sur M ».
- **Réponse fiscale.** « Journal Crypto ne calcule pas de plus-value imposable et ne remplace ni un outil de déclaration ni un professionnel » est exacte et suffit. Elle ne cite ni article ni taux, donc rien à tenir à jour.
- **Tableau par erreur.** Le titre « Résultat de vos trades, par erreur notée » n'affirme plus de causalité.

## Ce qui manque
**Indispensable avant de montrer à de vrais débutants** : rien.

**Utile, à faire avant ou juste après les premiers retours**
- L'aide des frais (erreur 1) et la phrase de lecture du rapport (erreur 2) : deux textes, aucune fonction.

**Utile plus tard**
- Le compte des trades avec frais dans le bilan.
- Un champ « Stop prévu » pour un résultat en multiples du risque, déjà noté dans la spec.

**Points reportés par décision de l'humain : je maintiens mon avis sur les trois, sans en faire un obstacle.**
- Liste d'erreurs élargie : « Émotion » reste trop large pour être exploitable. Le report est défendable tant que les retours d'utilisateurs sont bien recueillis.
- Mention « TTC » : à trancher avec le juriste avant l'ouverture au public, pas avant une démonstration.
- Plafond de 20 trades : le concurrent gratuit et sans plafond existe toujours (voir « Marché et prix »). L'hypothèse à risque n° 2 du brief reste aggravée.

**Hors sujet, à ne pas ajouter** : inchangé (calcul fiscal, cours en direct, connexion aux plateformes, affiliation).

## Marché et prix
- Rien de nouveau depuis le premier passage, le même jour ; le tableau des prix de `docs/expert.md` reste valable.
- Stonk Journal revérifié : son site décrit toujours une offre gratuite avec saisie manuelle illimitée, sans plafond mensuel de trades. Les sources divergent sur l'existence d'une offre Pro à 10 $ par mois.
- Kraken affiche 1 % de frais sur les achats instantanés et 1,5 % sur les ordres personnalisés de son application grand public. Un aller-retour coûte donc 2 % ou plus au débutant qui n'utilise pas l'interface avancée. Le champ « Frais payés » était bien la correction prioritaire, et l'erreur 1 ci-dessus n'est pas cosmétique.
- Effet des règles sur la cible : inchangé. Le débutant français fait du comptant en euro sur une plateforme autorisée ; les libellés, le choix par défaut « Achat puis revente (long) » et l'exemple `BTC/EUR` sont écrits pour lui.

## Non vérifié
- Devise de prélèvement des frais selon les plateformes (monnaie de cotation ou crypto reçue) : les pages de barème consultées ne le précisent pas ; usage du métier.
- Existence actuelle de l'offre Pro de Stonk Journal à 10 $ par mois : sources contradictoires.
- Les réserves de la section « Non vérifié » du premier rapport restent entières : grilles de frais officielles, texte de la décision AMF, article 150 VH bis du CGI.
- Relèvent d'un juriste :
  - l'affichage du prix (TTC ou franchise de TVA) ;
  - l'absence du prix sur `/app/abonnement`, là où l'utilisateur s'engage (défaut n° 5 du backlog) : information précontractuelle, règle citée de mémoire ;
  - le moment où une résiliation prend effet : `docs/lancement/legal.md` demande de vérifier ce que « l'écrit `/cgu` », or l'article 4 des conditions dit seulement « à tout moment », sans préciser si l'accès Pro court jusqu'à l'échéance ;
  - la frontière avec le conseil en crypto-actifs si la phrase de lecture du rapport (erreur 2) est jugée trop directive ;
  - les quatre clauses réservées de `src/legal/config.ts`.

## Sources
- Kraken, barème des frais : https://www.kraken.com/help/fees
- Kraken, aperçu des frais (aide) : https://support.kraken.com/au/articles/360030303832-overview-of-fees-on-kraken?mode=consumerapp
- Stonk Journal, « Best Free Trading Journals in 2026 » : https://stonkjournal.com/articles/best-free-trading-journals-2026
- Stonk Journal, comparaison avec Tradervue : https://stonkjournal.com/articles/stonkjournal-vs-tradervue
- TradingToolsHub, guide des prix de Stonk Journal (tiers) : https://tradingtoolshub.com/blog/stonk-journal-pricing-guide-2026/
- Sources du premier passage : voir `apps/journal-crypto/docs/expert.md`.

# Expert trading crypto des particuliers débutants (France) — journal-crypto — mode note — 9 décembre 2026

## Note de l'idée

Note établie à partir de mes deux rapports du 8 décembre 2026 (`/home/user/ajc_11/apps/journal-crypto/docs/expert.md`) et du brief (`/home/user/ajc_11/apps/journal-crypto/docs/brief.md`). Seul le premier critère a demandé une recherche aujourd'hui : mes rapports ne contenaient aucun chiffre sur la taille de la cible.

| Critère | Note | Chiffres vérifiés | Source |
|---|---|---|---|
| Le problème est réel et fréquent | 3/5 | 11 % des Français détiennent des crypto-actifs (baromètre Adan/Ipsos 2026), 12 % selon l'AMF (juin 2026, plus de 9 000 adultes) ; 39 % de ceux qui ont vendu l'ont fait pour limiter des pertes déjà importantes. Kraken prend 1 % par achat instantané, soit 2 % ou plus par aller-retour, ce qui suffit à inverser le signe d'un petit trade. Limite : ces chiffres comptent des détenteurs, pas des débutants qui tradent activement ; la part qui a le problème du journal n'est mesurée nulle part. | https://cryptoast.fr/11-francais-detiennent-cryptomonnaies/ ; https://www.moneyvox.fr/banque/actualites/111535/crypto-actifs-un-francais-sur-cinq-en-detient-ou-en-a-detenu-selon-amf ; https://www.kraken.com/help/fees |
| Quelqu'un paierait pour ça | 2/5 | Les journaux établis se vendent 30 à 99 $ par mois (TradeZella 35, 59 et 99 $ ; Edgewonk 35 $ ou 197 $/an ; Tradervue 29,95 et 49,95 $), mais à des traders confirmés. Pour la cible débutant, les offres relevées sont à 10 $ (Madlytics, Stonk Journal Pro) ou à 0. Aucun chiffre ne montre qu'un débutant paie 5 € : le test n° 2 du brief n'a pas été fait. | https://help.tradezella.com/en/articles/8911582-our-pricing ; https://edgewonk.com/pricing ; https://www.tradervue.com/site/pricing |
| Peu d'alternatives gratuites | 1/5 | Stonk Journal : saisie manuelle gratuite, illimitée, frais par trade compris. Madlytics : gratuit jusqu'à 25 trades. Le plafond gratuit du brief est de 20 trades, donc en dessous des deux. S'y ajoute le tableur, alternative que le brief nomme lui-même. | https://stonkjournal.com/articles/best-free-trading-journals-2026 ; https://www.capterra.com/p/10045415/Madlytics/ |
| Simple à construire | 5/5 | 3 fonctions (noter un trade, bilan, plafond et abonnement), 0 service tiers hors socle, pas d'import ni de cours. Mes deux passages du 8 décembre n'ont laissé aucune erreur indispensable. | `/home/user/ajc_11/apps/journal-crypto/docs/brief.md` ; `/home/user/ajc_11/apps/journal-crypto/docs/expert.md` |
| Peu de risque légal ou réglementaire | 4/5 | Deux règles récentes touchent le secteur sans viser l'app : autorisation MiCA obligatoire depuis le 1er juillet 2026, contrats perpétuels soumis au régime des CFD depuis le 3 décembre 2026. L'app ne commercialise rien et ne recommande rien. Un point retiré : 4 clauses de `src/legal/config.ts` restent à compléter, et la frontière avec le conseil en crypto-actifs n'est pas confirmée par un juriste. | https://www.amf-france.org/fr/actualites-publications/actualites/lautorite-des-marches-financiers-ajuste-sa-mesure-dintervention-sur-les-cfd-pour-clarifier-son ; https://www.amf-france.org/fr/espace-epargnants/actualites-mises-en-garde/entree-en-application-du-reglement-europeen-mica-quelles-consequences-pour-les-detenteurs-de-cryptos |

Total : 15/25. Ce qui pèse le plus est l'existence d'un journal gratuit et sans plafond pour la même saisie manuelle (Stonk Journal) : il tire vers le bas à la fois « alternatives gratuites » et « quelqu'un paierait », alors que la construction et le droit ne posent pas de difficulté.

## Non vérifié
- Les chiffres Adan et AMF sur la détention viennent des résumés de recherche de ce jour (Cryptoast, MoneyVox) ; je n'ai ouvert ni le baromètre Adan ni la lettre de l'Observatoire de l'épargne de l'AMF. Une troisième étude (mc2i) donne 6 %.
- Je n'ai trouvé aucun chiffre sur la part des détenteurs qui tradent activement, ni sur ceux qui tiennent ou abandonnent un journal. La note de 3/5 du premier critère repose donc sur la taille de la population, pas sur la fréquence du problème ; le test n° 1 du brief (10 débutants pendant un mois) reste le seul moyen de la mesurer.
- Les prix de Madlytics viennent de Capterra, pas de l'éditeur. L'existence actuelle de l'offre Pro de Stonk Journal à 10 $ est contestée entre sources. Les prix n'ont pas été revérifiés aujourd'hui : ils datent du 8 décembre 2026.
- Les réserves juridiques de mes rapports restent entières : texte de la décision AMF non lu (seule l'actualité l'a été), frontière avec le conseil en crypto-actifs à confirmer par un juriste.

## Sources
- Cryptoast, baromètre Adan 2026 : https://cryptoast.fr/11-francais-detiennent-cryptomonnaies/
- Adan, baromètre 2026 (source primaire, non ouverte) : https://en.adan.eu/publications/articles/barometre-2026-l-adoption-des-crypto-actifs-en-france-et-en-europe
- MoneyVox, enquête AMF 2026 : https://www.moneyvox.fr/banque/actualites/111535/crypto-actifs-un-francais-sur-cinq-en-detient-ou-en-a-detenu-selon-amf
- Kraken, barème des frais : https://www.kraken.com/help/fees
- TradeZella, prix : https://help.tradezella.com/en/articles/8911582-our-pricing
- Edgewonk, prix : https://edgewonk.com/pricing
- Tradervue, prix : https://www.tradervue.com/site/pricing
- Stonk Journal : https://stonkjournal.com/articles/best-free-trading-journals-2026
- Madlytics (Capterra) : https://www.capterra.com/p/10045415/Madlytics/
- AMF, CFD et contrats perpétuels, 3 décembre 2026 : https://www.amf-france.org/fr/actualites-publications/actualites/lautorite-des-marches-financiers-ajuste-sa-mesure-dintervention-sur-les-cfd-pour-clarifier-son
- AMF, entrée en application de MiCA, 27 juillet 2026 : https://www.amf-france.org/fr/espace-epargnants/actualites-mises-en-garde/entree-en-application-du-reglement-europeen-mica-quelles-consequences-pour-les-detenteurs-de-cryptos
