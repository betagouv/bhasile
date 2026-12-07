# Import RMU

Le fichier « Suivi des sorties administratives » est envoyé par chaque région : un onglet, un bloc par département, un mois par colonne. Il alimente la table `Rmu` (une ligne par département × mois).

Un super admin le charge dans **Paramètres → Cockpit admin → Import RMU**. Comme pour l’OFII, le fichier est d’abord simulé sans rien écrire, puis importé en une transaction ; une seule erreur bloque tout l’import. Le fichier est archivé sous `superadmin/rmu/<AAAA>/` du bucket `DOCS_BUCKET_NAME`.

Le code vit dans `src/app/api/rmu-imports/`, sur le modèle de l’[import OFII](ofii_referential.md#ajouter-un-autre-import-au-cockpit).

## Règles

- **Totaux** : le bloc qui suit un en-tête « Total Région » est ignoré et signalé dans la simulation.
- **Département** : résolu par son nom (fautes connues corrigées dans `departement-name.server.util.ts`) ; un nom inconnu ou un département présent deux fois est une erreur.
- **Cases** : une case remplie doit être un entier positif ou nul (« NC », `2.5`, `-3` sont des erreurs). Les colonnes « Cumul » et « Commentaires » sont ignorées.
- **Le fichier fait foi** : pour chaque département × mois ayant au moins une case remplie, les quatre valeurs sont écrites, une case vide effaçant la valeur en base. Un mois entièrement vide n’est pas touché.

## Secours : script Scalingo

```bash
yarn script rmu-fill <clef_s3_du_fichier_xlsx>
```
