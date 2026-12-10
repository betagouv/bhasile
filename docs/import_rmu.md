# Import RMU

Le fichier "Suivi des sorties administratives" est envoyé par chaque région : un onglet, un bloc par département, un mois par colonne. Il alimente la table `Rmu` (une ligne par département x mois).

Un super admin le charge dans **Paramètres → Cockpit admin → Import RMU**. Le fichier est d’abord simulé sans rien écrire, puis importé ; une seule erreur bloque volontairement tout l'import. Le fichier est archivé dans le bucket `DOCS_BUCKET_NAME`.

## Règles

- **Totaux** : le bloc qui suit un en-tête « Total Région » est ignoré.
- **Département** : résolu par son nom (fautes connues corrigées dans `departement-name.server.util.ts`) ; un nom inconnu ou un département présent deux fois est une erreur.
- **Lignes** : un libellé inconnu, ou une ligne placée avant le nom de son département, est une erreur.
- **Cases** : une case remplie doit être un entier positif ou nul. Les colonnes « Cumul » et « Commentaires » sont ignorées.
- **Le fichier fait foi** : pour chaque département x mois ayant au moins une case remplie, les quatre valeurs sont écrites, une case vide effaçant la valeur en base. Un mois entièrement vide n’est pas touché.

## Secours : script Scalingo

```bash
yarn script rmu-fill <clef_s3_du_fichier_xlsx>
```
