# Contenu de la page « Modèles et ressources »

Cette page est alimentée par les tables `FaqDocument` et `Faq`, gérées depuis le cockpit admin (« Documents de la FAQ » et « Questions de la FAQ »).

## Documents

Chaque document porte son bloc, son onglet, sa section (facultative) et un fichier ou un lien externe. Blocs, onglets, sections et documents sont triés par ordre alphabétique.

## FAQ

Les questions viennent de la table `Faq` : un onglet par `category`, questions triées par ordre alphabétique, réponse en Markdown dans `contentMarkdown`.

## Recherches suggérées

`RESSOURCES_SEARCH_SUGGESTIONS` (`src/config/ressources.config.ts`) contient la liste des mots-clés proposés sous la barre de recherche. Vérifier qu'un mot-clé suggéré remonte bien des résultats.
