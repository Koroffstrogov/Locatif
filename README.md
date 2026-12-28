# Locatif · V3.0

Simulateur pédagogique d’investissement locatif en France. Le projet de démonstration à 140 000 € utilise un profil familial fictif. Personnalisez les paramètres avant d’interpréter les résultats.

## Démarrage

Téléchargez le dépôt avec **Code → Download ZIP**, décompressez-le et ouvrez `Locatif/Locatif-V3.0.html` dans un navigateur moderne. Le simulateur fonctionne hors connexion, y compris les animations Three.js.

- **Comprendre** suit les flux de l’achat à la revente. La largeur des flèches et la fréquence des pièces indiquent les montants. Les barres répartissent les entrées et les sorties du propriétaire.
- **Mon projet** regroupe les réglages et le profil du foyer.
- **Comparer** explique les écarts entre location nue, meublée et SCI à l’IS.
- **Optimiser** permet de tester une offre et un financement.
- **Mes projets** permet d’importer des études personnelles.

Les sauvegardes du navigateur restent locales. Utilisez l’export JSON pour les transférer et conservez-les hors du dépôt public.

## Lire une opération

Dans **Comprendre**, choisissez **Année** ou **Mois moyen** pour la location. Cette moyenne répartit les montants annuels sur douze mois, y compris les dépenses ponctuelles. Cliquez sur **Banque** pour distinguer le remboursement du capital du coût du crédit. **Pas à pas** suit chaque trajet jusqu’au dernier centime. La légende de la pièce explique l’échelle. Le tableau sous la carte conserve les résultats annuels.

## Développement

Sources, documentation et tests dans `Locatif/`. Depuis ce dossier, exécutez `python build.py` pour actualiser `Locatif-V3.0.html`, les livrables dans `../outputs/` et la version installable dans `locatif/dist/`. Consultez `LIRE-MOI.txt` pour les tests Node.js et les limites du calcul. Three.js r158 est intégré sous licence MIT.

`circuits.js` regroupe les flux de `flux.js` par sens de paiement et prépare les quantités. `maquettes.js` construit les décors et `ville.js` anime les trajets. `learn.js` relie la carte, le bilan et le parcours pas à pas. Les tests de cohérence des montants se lancent avec `node --test test-circuits.cjs`. Le contrôle du rendu hors ligne avec et sans WebGL se lance avec `node test-ville.cjs` après installation de Playwright et Chromium.

Les projections reposent sur des hypothèses fiscales constantes et ne remplacent pas une étude personnalisée.
