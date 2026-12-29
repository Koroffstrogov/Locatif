# Locatif · V3.0

Simulateur pédagogique d’investissement locatif en France. Le projet de démonstration à 140 000 € utilise un profil familial fictif. Personnalisez les paramètres avant d’interpréter les résultats.

## Démarrage

Téléchargez le dépôt avec **Code → Download ZIP**, décompressez-le et ouvrez `Locatif/Locatif-V3.0.html` dans un navigateur moderne. Le simulateur fonctionne hors connexion, y compris les animations Three.js.

- **Accueil** réunit la saisie du bien et du prêt, le budget mensuel, les flux de location, le bilan après revente et les principales hypothèses du projet.
- **Comprendre** suit les flux de l’achat à la revente. La largeur des flèches et la fréquence des pièces indiquent les montants. Les barres répartissent les sources de financement et les sorties.
- **Mon projet** regroupe les réglages et le profil du foyer.
- **Comparer** explique les écarts entre location nue, meublée et SCI à l’IS.
- **Optimiser** permet de tester une offre et un financement.
- **Mes projets** permet d’importer des études personnelles.

Les sauvegardes du navigateur restent locales. Utilisez l’export JSON pour les transférer et conservez-les hors du dépôt public.

## Lire la simulation

Sur l’accueil, cliquez sur une année du graphique pour afficher ses entrées, ses sorties et son solde, avec les moyennes par mois. Le bouton **Tableau** affiche les montants au centime. Le solde locatif exclut les versements personnels. Le bilan après revente compare ce que le foyer a versé, apport compris, à ce qu’il récupère.

Dans **Prix à négocier**, sélectionnez le complément mensuel maximal ou l’excédent net visé et la période de calcul. Le prix plafond est exprimé en euros entiers, net vendeur. L’objectif porte sur la période de location. La comparaison avec un placement relève de l’écran **Optimiser**. Pour vérifier le résultat sans écraser le bien initial, sélectionnez **Tester ce prix sur une copie** lorsqu’une baisse est nécessaire.

## Lire une opération

Dans **Comprendre**, choisissez **Année** ou **Mois moyen** pour la location. Cette moyenne répartit les montants annuels sur douze mois, y compris les dépenses ponctuelles. Cliquez sur **Banque** pour distinguer le remboursement du capital du coût du crédit. **Pas à pas** suit chaque trajet jusqu’au dernier centime. La légende de la pièce explique l’échelle. Le tableau sous la carte conserve les résultats annuels.

## Développement

Sources, documentation et tests dans `Locatif/`. Depuis ce dossier, exécutez `python build.py` pour actualiser `Locatif-V3.0.html`, les livrables dans `../outputs/` et la version installable dans `locatif/dist/`. Consultez `LIRE-MOI.txt` pour les tests Node.js et les limites du calcul. Three.js r158 est intégré sous licence MIT.

`circuits.js` regroupe les flux de `flux.js` par sens de paiement et prépare les quantités. `maquettes.js` construit les décors et `ville.js` anime les trajets. `learn.js` relie la carte, le bilan et le parcours pas à pas. Les tests de cohérence des montants se lancent avec `node --test test-circuits.cjs`. Le contrôle du rendu hors ligne avec et sans WebGL se lance avec `node test-ville.cjs` après installation de Playwright et Chromium.

Les tests de l’accueil se lancent avec `node --test test-accueil.cjs` puis `node test-accueil-ui.cjs` dans le même environnement Playwright.

Les projections reposent sur des hypothèses fiscales constantes et ne remplacent pas une étude personnalisée.
