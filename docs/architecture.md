# Architecture

## 🧱 Structure du projet

Le projet est basé sur :

- [Next.js](https://nextjs.org/), pour gérer plus facilement la synchronisation du code front-end et back-end
- Le [Design System de l'État](https://www.systeme-de-design.gouv.fr/), pour le design nécessaire au produit et l'accessibilité
- L'ORM [Prisma](https://www.prisma.io/) pour la documentation très fournie de Next-Prisma
- La base de données [PostgreSQL](https://www.postgresql.org/) pour structurer de manière "stricte" les données, un des enjeux du projet

## 🌳 Arborescence des fichiers

- `docs` : la documentation du projet
- `patches` : contient les patchs de bibliothèques, aujourd'hui utilisées pour avoir des classes Tailwind DSFR
- `prisma` : des données Prisma, comme le schéma de base de données et le système de seed
- `public` : les ressources statiques comme les SVG et documents Excel d'exemple
- `scripts` : les scripts exécutées en dehors de l'applcation principale
- `src` :
  - `app` :
    - `(authenticated)` : contient toutes les pages et composants associés des pages nécessitant une authentification avec ProConnect
    - `(not-authenticated)` : contient toutes les pages et composants associés des pages nécessitant ne nécessitant aucune authentification
    - `api` : chaque dossier désigne une entité. Chaque entité peut posséder :
      - Une `route` qui permet les interactions avec l'API : appel du schéma de validation de données, utilisation des query params, gestion des erreurs HTTP. Il peut appeler un `service` qui gère de la logique métier
      - Un `service` qui gère de la logique métier et peut appeler un `repository` en cas de besoin d'interaction avec la base de données
      - Un `repository` pour intéragir avec la base de données. Il ne doit pas contenir de logique métier
      - Un `schema` pour la validation des données (appelé dans `route`)
      - Un fichier `util` qui contient des méthodes utilitaires. Peut-être appelé de préférence dans le service
    - `components` : les composants réutilisables de l'application, souvent basés sur le DSFR
    - `hooks` : les hooks React de l'application. Ils contiennent principalement la logique métier et les appels réseau
    - `utils` : les méthodes utilitaires
  - `types` : contient les types TypeScript de l'application
- `tests` : suit la même arborescence que `src`, en y ajoutant des utilitaires de test

## 🧬 Nommage des types (schemas Zod)

Les schémas Zod vivent dans `src/schemas/` (`api/` pour l'API, `forms/` pour les formulaires). Les types qu'on en dérive suivent la convention `<Entité><Suffixe>` en PascalCase (ex : `OperateurApiRead`, `TransformationApiUpdate`, `ContactFormValues`).

| Suffixe      | Quand l'utiliser                                                |
| ------------ | --------------------------------------------------------------- |
| `FormValues` | Types utilisés dans l'UI des formulaires (`src/schemas/forms/`) |
| `ApiType`    | Type API quand lecture et écriture ne sont pas différenciées    |
| `ApiRead`    | Type API en lecture (lecture/écriture différenciées)            |
| `ApiWrite`   | Type API en écriture (création/update non différenciées)        |
| `ApiCreate`  | Type API en création (création/update différenciées)            |
| `ApiUpdate`  | Type API en update (création/update différenciées)              |

Quand un schéma `Api*` applique une transformation (coercition, `.transform()`, valeur par défaut, etc.), ce que le client envoie diffère du type inféré côté serveur. On ajoute alors un type parallèle suffixé `Client`, basé sur `z.input` au lieu de `z.infer` :

| Suffixe           | Pendant de  |
| ----------------- | ----------- |
| `ApiClient`       | `ApiType`   |
| `ApiWriteClient`  | `ApiWrite`  |
| `ApiCreateClient` | `ApiCreate` |
| `ApiUpdateClient` | `ApiUpdate` |

Exemple typique (`src/schemas/api/transformation.schema.ts`) :

```ts
export const transformationApiUpdateSchema = z.object({/* ... */});

// Type vu côté serveur après validation (sortie de Zod) :
export type TransformationApiUpdate = z.infer<
  typeof transformationApiUpdateSchema
>;

// Type que le client doit envoyer (entrée de Zod, avant transformation) :
export type TransformationApiUpdateClient = z.input<
  typeof transformationApiUpdateSchema
>;
```

## 🔨 Outils de développement

- [TypeScript](https://www.typescriptlang.org/) : faut-il encore le présenter ?
- [Vitest](https://vitest.dev/) et [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) pour combiner tests unitaires, d'intégration, d'accessibilité et de composant, avec un temps d'exécution raisonnable (pas de E2E)
- [Husky](https://github.com/typicode/husky) pour détecter les erreurs avant de les pousser sur git
- [ESLint](https://eslint.org/) et [StyleLint](https://stylelint.io/) pour la cohérence du TS et du CSS
- [Vite](https://vite.dev/) pour l'intégration avec l'écosystème Next et la vitesse d'exécution

### Warnings d'hydratation du DSFR

Le JS du DSFR (`dsfr.start()`) modifie le HTML rendu côté serveur (attributs `data-fr-js-*`, `class=""` laissé sur les tableaux, variables CSS en style inline sur les onglets), y compris sur le contenu des `Suspense` streamés avant que React ne l'hydrate. React signale alors en dev une divergence d'hydratation, sans effet en prod (il ne retire pas ces attributs).

En dev, `src/lib/dsfr/ignoreDsfrHydrationWarnings.ts` (appelé au chargement de `src/app/dsfr-bootstrap/index.tsx`, après l'interception de `console.error` par l'overlay de Next : depuis `instrumentation-client.ts`, l'overlay recevrait le warning avant le filtre) masque ces warnings, uniquement quand toutes les valeurs côté serveur qui divergent sont l'une de ces trois modifications du DSFR. Une divergence d'un autre attribut ou d'un texte reste affichée. Seul un attribut ou élément présent uniquement côté client, dans le même arbre que du bruit DSFR, serait masqué. Différer `dsfr.start()` a été écarté car les modales et disclosures DSFR ne répondraient pas pendant le chargement. Supprimer ce filtre si react-dsfr démarre un jour le DSFR après l'hydratation complète.

## 🚀 Services externes

- Remontée d'erreurs : [Sentry](https://sentry.io/)
- Hébergement de l'application et de la base de données : [Scalingo](https://scalingo.com/)
- Stockage objet : [OVH S3](https://www.ovhcloud.com/fr/public-cloud/object-storage/)
- Géocodage : [BAN / Géoplateforme](https://cartes.gouv.fr/aide/fr/guides-utilisateur/utiliser-les-services-de-la-geoplateforme/geocodage/) (`data.geopf.fr`, sans clé, 50 requêtes/s par IP). À chaque enregistrement, le serveur y cherche la commune de chaque adresse d'hébergement (`type=municipality`, retenue dans le département du code postal) et stocke son centre et son nom officiel dans `Adresse.communeLatitude` / `communeLongitude` / `communeGeocodee` (`ban.service.locateAdresses`, hors transaction). Commune introuvable ou BAN en échec ⇒ `null` ⇒ anomalie `ADRESSE_NON_LOCALISEE`, résorbée au prochain enregistrement. Stock existant : `yarn one-off 20260923-locate-adresses` (rejouable).
- Tokens d'API : seuls ceux des services métier lus par les crons (Démarche Numérique, Brevo) se remplacent dans le cockpit admin (`/parametres/cockpit-admin/tokens-api`), testés avant enregistrement puis chiffrés en base (`ApiToken`, AES-256-GCM, clé `SECRETS_ENCRYPTION_KEY`, une par environnement) ; à défaut, la variable d'environnement sert de repli. Les secrets d'infra et de build restent en variables d'environnement. Changer la clé : nouvelle valeur dans Scalingo (`openssl rand -base64 32`), puis ressaisir les tokens ; d'ici là, les crons échouent.

## 🗃️ Schéma de base de données (au 31/07/25)

![Base de données au 13/05/2026](db.png)

L'entité centrale est `Structure` : elle contient toutes les informations de base d'une structure, et les autres tables s'y réfèrent.

La table `Activite` contient des données de l'OFII, importées via un script. On fait correspondre avec la table `Structure` avec le code DNA. Toutes les autres informations sont remplies par l'utilisateur.

Une structure peut être liée à un ou plusieurs CPOM, et un CPOM peut concerner plusieurs structures : il s'agit donc d'une relation « m-n ». Par exemple, une structure peut être associée à un CPOM sur la période 2019–2024 puis à un autre CPOM pour 2025–2029.

## 🔐 Authentification

L'authentification passe uniquement par [ProConnect](https://www.proconnect.gouv.fr/), pour les agents comme pour les opérateurs. Les droits d'accès sont détaillés dans [Permissions](permissions.md).
