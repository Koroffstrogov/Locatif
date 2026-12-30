# Locatif · V4.0

Ouvrez [Locatif-V4.0.html](Locatif/Locatif-V4.0.html) après téléchargement pour utiliser le simulateur hors ligne.

**Passage à la V4.0** — Exportez vos projets en JSON depuis votre ancienne version. Dans le même espace de stockage, la V4 reprend les dossiers de la V3 dans un emplacement distinct. Si vous changez de navigateur ou de chemin et que vos projets ne sont pas visibles, utilisez **Mes projets → Importer**. Le format JSON reste compatible.

## Nouveautés de la V4.0

- L’accueil détaille les loyers, les remboursements, les charges et les impôts. Les bilans comparent la vente et le placement à effort identique.
- Les animations de Comprendre expliquent la répartition des flux et des charges.
- Le catalogue regroupe huit annonces avec des estimations modifiables et la provenance des montants.
- Dans Mes projets, le scénario pessimiste calcule le prix maximal ou l’apport minimal, avec une réserve de vacance séparée.

## Budget et risques

L’accueil affiche les deux prix plafonds avec les honoraires acquéreur. Choisissez **En moyenne** ou **Chaque mois** pour changer l’objectif du dossier. Le prix net vendeur reste détaillé dans **Prix à négocier**. La baisse et son pourcentage portent sur le total honoraires compris.

- **Plafond moyen**. Locatif divise la somme des versements nécessaires pendant le crédit par le nombre de mois du crédit, jusqu’à la vente si elle intervient avant. Une moyenne peut masquer des pointes.
- **Plafond strict**. Chaque mois jusqu’à la vente doit respecter le budget, y compris les travaux programmés et le renouvellement du mobilier. L’apport et le solde de la revente restent séparés. Les impôts et les charges récurrentes sont lissés sur douze mois.
- **Tester les risques**. Six essais temporaires recalculent les versements et le gain de revente avec une baisse du loyer, une vacance accrue, une hausse de taxe et de copropriété, un changement de gestion ou d’entretien et une variation des frais de vente. L’entretien mis en réserve reste disponible. Seules les dépenses réelles admissibles sont susceptibles de réduire le résultat au réel.

Sur C1, à 89 755 € pour un budget de 150 € en moyenne, le pic atteint 186,67 €. À 83 140 €, le plafond strict est respecté. Sur P1, le budget de 10 000 € de travaux en janvier 2033 empêche de tenir 150 € chaque mois avec cet apport. Vérifiez le devis, le loyer et les charges avant toute offre.

Simulateur pédagogique d’investissement locatif en France. Le projet de démonstration à 140 000 € utilise un profil familial fictif. Personnalisez les paramètres avant d’interpréter les résultats.

## Démarrage

Téléchargez le dépôt avec **Code → Download ZIP**, décompressez-le et ouvrez `Locatif/Locatif-V4.0.html` dans un navigateur moderne. Le simulateur fonctionne hors connexion, y compris les animations Three.js.

- **Accueil** réunit la saisie du bien et du prêt, le budget mensuel, les flux de location, le bilan après revente et les principales hypothèses du projet.
- **Comprendre** suit les flux de l’achat à la revente. La largeur des flèches et la fréquence des pièces indiquent les montants. Les barres répartissent les sources de financement et les sorties.
- **Mon projet** regroupe les réglages et le profil du foyer.
- **Comparer** explique les écarts entre location nue, meublée et SCI à l’IS.
- **Optimiser** permet de tester une offre et un financement.
- **Mes projets** compare les huit annonces du catalogue et les études personnelles.

Les sauvegardes du navigateur restent locales. Utilisez l’export JSON pour les transférer et conservez-les hors du dépôt public.

## Lire la simulation

Le bloc **Charges** affiche la moyenne mensuelle de la première année. Cliquez sur ce montant ou sur **Charges** dans le graphique pour détailler les dépenses. Les entrées sont en vert. Chaque barre de sorties regroupe le crédit avec assurance en bleu, les charges nettes en orange et les impôts, taxe foncière comprise, en rose.

Sur l’accueil, cliquez sur une année du graphique pour afficher ses entrées, ses sorties et son solde, avec les moyennes par mois. Le bouton **Tableau** affiche les montants au centime. Le solde locatif exclut les versements personnels. Le bilan après revente compare ce que le foyer a versé, apport compris, à ce qu’il récupère.

Dans **Prix à négocier**, sélectionnez le complément mensuel maximal ou l’excédent net visé et la période de calcul. Le prix plafond est exprimé en euros entiers, net vendeur. L’objectif porte sur la période de location. L’écran **Optimiser** permet aussi de tenir compte du rendement d’un placement pour négocier en location nue. Pour vérifier le résultat sans écraser le bien initial, sélectionnez **Tester ce prix sur une copie** lorsqu’une baisse est nécessaire.

**Revente en fin de crédit** compare le bien vendu après la dernière échéance et un placement au taux net annuel modifiable. Le placement reçoit le même versement initial et les mêmes compléments mensuels. Les barres indiquent le montant récupéré. Le gain net déduit les versements. **Calcul** détaille les montants et le taux auquel les deux options se rejoignent.

Si la date de vente choisie diffère du terme, les deux bilans sont affichés à la même échelle. Cliquez sur un prix de revente pour le modifier à cette date uniquement. Videz le champ pour rétablir l’estimation automatique.

## Comparer les annonces

**Mes projets → Pessimiste** s’ouvre sur les huit annonces d’origine. La limite initiale de 150 € s’applique séparément à chacun des 300 mois de 2027 à 2051. Les prix incluent les honoraires acquéreur. Le calcul conserve 25 ans de crédit, la location nue au réel, l’entretien payé et les travaux prévus. Il cumule une baisse de 10 % du loyer hors charges, un mois vacant par an au total, 7 % de gestion, un taux de crédit de 4 % et une hausse de 20 % de la taxe foncière et de la copropriété sans hausse des charges récupérées par mois loué. Les 5 % de frais de revente jouent uniquement sur le bilan final.

Pour acheter **au prix affiché**, la colonne bleue indique le plus petit apport en euros entiers qui permet de tenir le budget. Le calcul conserve les frais d’achat et recalcule à chaque essai le capital emprunté, l’assurance, les intérêts et les impôts. Le montant sous l’apport est l’écart par rapport aux 17 000 € prévus. Le total à prévoir au départ additionne l’apport et la réserve de vacance. Cliquez sur l’apport pour vérifier le pic avec un euro de moins et créer une copie avec le prix d’origine. Le test sans crédit utilise le coût exact au centime, en conservant les frais fixes du modèle. Pour P1, même sans prêt, les travaux entraînent un pic de 9 849,35 € avec réserve.

La colonne verte « Prix à négocier » conserve 17 000 € d’apport et suppose une réserve disponible en plus de l’apport. Si chaque janvier est vacant, cette avance remplace les recettes manquantes par rapport au budget lissé. Elle couvre 11/12 du loyer après gestion et des charges récupérées, arrondis au centime supérieur. Les onze mois loués la reconstituent. La dernière colonne compare les pics avec et sans cette avance. Les impôts et charges récurrents restent répartis sur douze mois dans les deux cas. Un appel de fonds, une facture annuelle ou une vacance plus longue peuvent entraîner un dépassement.

À 150 €, sept biens ont un prix compatible avec réserve, aucun sans réserve. Les travaux de 10 000 € de P1 en janvier 2033 dépassent le budget même au prix minimal compatible avec l’apport. Cliquez sur un prix pour vérifier le dernier euro, comparer au scénario initial et créer une copie en conservant les originaux. Le budget de cette vue se modifie temporairement.

**Mes projets → Catalogue** affiche les huit biens par effort mensuel croissant. Le montant de la première année est également une moyenne par mois. Le budget initial est de 150 € par mois en moyenne sur les 25 ans de crédit, avec 17 000 € d’apport et une gestion directe. Choisissez un autre montant ou une autre période pour simuler un objectif commun, sans modifier les dossiers. Cliquez sur les titres pour trier.

Le prix à négocier comprend les honoraires acquéreur renseignés. Pour C3, les 219 000 € affichés comprennent 9 000 € fixes. À l’objectif initial, le plafond de 109 027 € correspond à 100 027 € net vendeur. Les sept autres annonces indiquent des honoraires vendeur. Locatif conserve donc 0 € d’honoraires acquéreur supplémentaires. Vérifiez le mandat avant de modifier ce montant. Le plafond calculé indique le prix compatible avec le budget. La marge de négociation réelle reste à vérifier.

Cliquez sur le nom pour consulter les hypothèses, sur la flèche pour ouvrir et enregistrer le bien. Le tableau reprend les dossiers reconnus. **Enregistrés** inclut toutes les études personnelles et leurs variantes. L’import ignore les doublons identiques et conserve les versions différentes. Les dossiers homonymes portent un numéro. Le catalogue garde la priorité à la version déjà présente.

## Étudier une annonce

Dans **Mes projets → Exemples → Ajouter**, chargez les huit appartements de Pont-de-Chéruy et Chavanoz. Le catalogue du 29 décembre 2026 est un relevé ponctuel. Les annonces, les loyers et les budgets restent à vérifier. Les exemples déjà reconnus ne sont pas ajoutés une seconde fois. L’import manuel d’une sauvegarde JSON reste un ajout indépendant.

Dans **Modifier la fiche**, conservez l’URL, la date de consultation, les surfaces, le bail, le DPE, les annexes, les travaux et les justificatifs reçus. Le prix au m² utilise le prix vendeur augmenté des frais d’agence, divisé par la surface annoncée ou, à défaut, la surface Carrez.

Sur l’accueil, cliquez sur la mention **Confirmé**, **Calculé**, **Estimé** ou **Manquant** sous un montant. Vous pouvez saisir une source, une date et une explication. Une modification manuelle d’un montant confirmé le rend estimé et conserve la référence initiale. Les montants manquants gardent leur valeur provisoire dans le calcul. Les anciens projets sans sources sont traités comme des estimations. La sauvegarde JSON inclut la fiche et ses sources.

Dans **Loyer CC et provisions**, 680 € charges comprises moins 30 € de provisions donnent 650 € hors charges par mois. Le budget annuel du syndic reste distinct. Si les provisions correspondent aux seules dépenses récupérables de copropriété, cochez l’estimation automatique. Sur 1 300 € de copropriété, 360 € récupérables laissent 940 € à la charge du propriétaire à occupation complète. Un pourcentage saisi directement délie les deux montants.

## Estimer les frais

**Accueil → Estimer les frais** compare les chiffres saisis aux propositions. Une fiche vierge utilise la commune et la surface pour compléter les postes manquants de taxe foncière et de copropriété. Le catalogue a été recalculé. Au chargement d’une ancienne annonce reconnue, seuls les postes encore rattachés aux hypothèses initiales sont actualisés. Les saisies personnelles, les justificatifs et les variantes restent prioritaires. Une saisie manuelle interrompt le suivi du poste concerné.

- La taxe foncière est extrapolée à partir de deux annonces à Chavanoz et d’une à Pont-de-Chéruy. La copropriété utilise la médiane de trois montants au m² des deux communes. L’outil arrondit les projections locales à 50 € près. Les extrêmes des observations sont indicatifs. Demandez l’avis de taxe foncière et le décompte du syndic. Ailleurs, indiquez vos propres montants annuels au m².
- Pour les honoraires d’achat, choisissez le payeur et vérifiez si le prix affiché comprend les frais. Le taux de départ de 5 % du prix vendeur est modifiable. Si les honoraires sont inclus, 210 000 € se répartissent à ce taux entre 200 000 € de prix vendeur et 10 000 € d’honoraires. Aucun ajout pour un payeur inconnu.
- La gestion locative peut être directe ou déléguée. En cas de mandat, l’hypothèse de départ est de 7 % des loyers hors charges encaissés. Vérifiez le taux sur le contrat.

## Lire une opération

**Comprendre → Charges · Qui paie quoi ?** suit en cinq étapes les montants de l’année choisie. Les deux premières étapes supposent un logement occupé. La régularisation simule douze mois loués et des provisions affectées à la copropriété seule. Testez 20 € puis 40 € de provisions sur C2. Les étapes suivantes intègrent la vacance et distinguent charges, taxe foncière, remboursement du capital et déductions fiscales. Les essais de provisions et de taxe d’enlèvement des ordures ménagères restent temporaires. La largeur des flèches et le nombre de pièces sont relatifs aux montants de la scène, avec un minimum visible.

Dans **Comprendre**, choisissez **Année** ou **Mois moyen** pour la location. Cette moyenne répartit les montants annuels sur douze mois, y compris les dépenses ponctuelles. Cliquez sur **Banque** pour distinguer le remboursement du capital du coût du crédit. **Pas à pas** suit chaque trajet jusqu’au dernier centime. La légende de la pièce explique l’échelle. Le tableau sous la carte conserve les résultats annuels.

## Développement

Sources, documentation et tests dans `Locatif/`. Depuis ce dossier, exécutez `python build.py` pour actualiser `Locatif-V4.0.html`, les livrables dans `../outputs/` et la version installable dans `locatif/dist/`. Consultez `LIRE-MOI.txt` pour les tests Node.js et les limites du calcul. Three.js r158 est intégré sous licence MIT.

`circuits.js` regroupe les flux de `flux.js` par sens de paiement et prépare les quantités. `maquettes.js` construit les décors et `ville.js` anime les trajets. `learn.js` relie la carte, le bilan et le parcours pas à pas. Les tests de cohérence des montants se lancent avec `node --test test-circuits.cjs`. Le contrôle du rendu hors ligne avec et sans WebGL se lance avec `node test-ville.cjs` après installation de Playwright et Chromium.

Les tests de l’accueil et des seuils se lancent avec `node --test test-accueil.cjs test-risques.cjs test-fiscal-cases.cjs` puis `node test-accueil-ui.cjs`, `node test-risques-ui.cjs` et `node test-readings-ui.cjs` dans le même environnement Playwright.

Les contrôles de la fiche et du catalogue se lancent avec `node --test test-listing.cjs` puis `node test-listing-ui.cjs`. Le catalogue inclus dans le fichier autonome provient de `Locatif/catalogue-38230.json`.

Les estimations et la leçon utilisent `estimates.js`, `charges.js` et `charge-scene.js`. Vérifiez les calculs avec `node --test test-estimates.cjs test-charges.cjs` puis le fichier autonome avec `node test-estimates-ui.cjs` et `node test-charges-ui.cjs`.

Les tests du comparatif sont `node --test test-project-compare.cjs` et `node test-projects-ui.cjs`. Le fichier `catalogue-v1-ref.json` conserve les anciennes hypothèses pour reconnaître les données inchangées à l’import.

Les projections reposent sur des hypothèses fiscales constantes et ne remplacent pas une étude personnalisée.

Les tests du scénario pessimiste se lancent avec `node --test test-pessimiste.cjs` et `node test-pessimiste-ui.cjs`. La reprise des dossiers V3 se vérifie avec `node test-migration-ui.cjs`.
