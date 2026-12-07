# Contenu de la page « Modèles et ressources »

Cette page est alimentée par les tables `FaqDocument` et `Faq`, gérées depuis le cockpit admin (« Documents de la FAQ » et « Questions de la FAQ »).

## Documents

Chaque document porte son bloc, son onglet, sa section (facultative) et un fichier ou un lien externe. Blocs, onglets, sections et documents sont triés par ordre alphabétique.

## FAQ

Les questions viennent de la table `Faq` : un onglet par `category`, questions triées par ordre alphabétique, réponse en Markdown dans `contentMarkdown`.

## Recherches suggérées

`ressources/_suggestions.md`, dans le bucket `DOCS_BUCKET_NAME`, contient la liste des mots-clés proposés sous la barre de recherche,
un par ligne, préfixés d'un tiret. Vérifier qu'un mot-clé suggéré remonte bien des résultats.
