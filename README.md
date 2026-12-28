# Locatif · V3.0

Simulateur pédagogique d’investissement locatif en France. Le projet de démonstration à 140 000 € utilise un profil familial fictif. Personnalisez les paramètres avant d’interpréter les résultats.

## Démarrage

Téléchargez le dépôt avec **Code → Download ZIP**, décompressez-le et ouvrez `Locatif/Locatif-V3.0.html` dans un navigateur moderne. Le simulateur fonctionne hors connexion, y compris les animations Three.js.

- **Comprendre** explore les flux de l’achat à la revente.
- **Mon projet** regroupe les réglages et le profil du foyer.
- **Comparer** explique les écarts entre location nue, meublée et SCI à l’IS.
- **Optimiser** permet de tester une offre et un financement.
- **Mes projets** permet d’importer des études personnelles.

Les sauvegardes du navigateur restent locales. Utilisez l’export JSON pour les transférer et conservez-les hors du dépôt public.

## Développement

Sources, documentation et tests dans `Locatif/`. Depuis ce dossier, exécutez `python build.py` pour reconstruire les livrables dans `outputs/` et `locatif/dist/`. Consultez `LIRE-MOI.txt` pour les tests Node.js et les limites du calcul. Three.js r158 est intégré sous licence MIT.

Les projections reposent sur des hypothèses fiscales constantes et ne remplacent pas une étude personnalisée.
