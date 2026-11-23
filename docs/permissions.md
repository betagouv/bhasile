# Rôles et périmètres géographiques

Un user a accès à Bhasile si son compte est **activé**. Ses droits viennent de son **périmètre** s'il est agent, de ses **binômes** s'il est opérateur.

![Périmètres et binômes](perimeters_and_grants.png)

## Modèle

### Tables

| Table / colonne                     | Rôle                                                                                                                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Perimeter`                         | Service nommé (« DDETS Finistère », « SGAR Bretagne »), nom unique. Porte les binômes d'écriture de ses agents ; aucun s'il est national.                                    |
| `User.perimeterId`                  | Le périmètre d'un agent. Un seul par agent, partagé entre plusieurs agents.                                                                                                  |
| `Grant`                             | Binôme `rôle × zone` : `role` (`LECTEUR` < `EDITEUR` < `ADMIN`), `scope`, cible selon le scope. Appartient à un périmètre (`perimeterId`) ou à un user opérateur (`userId`). |
| `User.operateurId`                  | Renseigné = user opérateur.                                                                                                                                                  |
| `User.isActivated`, `deactivatedAt` | État du compte, lu par `getAccountStatus` seulement.                                                                                                                         |
| `User.isSuperAdmin`                 | Équipe Bhasile.                                                                                                                                                              |

Plusieurs périmètres peuvent couvrir la même zone.

### Qui a quels droits

- **Désactivé** : rien.
- **En attente** : droits de contact seulement (\*).
- **Superadmin** : tous les droits, hors messagerie (ni message, ni fichier, ni accusé de lecture), dont le cockpit admin (`/parametres/cockpit-admin`, ouvert dans `pages.ts` par `canAccessCockpitAdmin`, sujet CASL `CockpitAdmin`).
- **Agent** : rattaché obligatoirement à un unique périmètre. Droits : la lecture nationale, commune à tous les agents et calculée, plus les binômes de son périmètre (aujourd'hui `ADMIN` sur sa région ou son département). Un périmètre national n'a aucun binôme : aucun agent n'écrit au niveau national, seul le superadmin a tous les droits.
- **Opérateur** : binômes « rôle × zone » attribués un à un, limités à son opérateur, plus ses droits de contact (\*). Aujourd'hui en lecture seule, sur les structures finalisées et les CPOM de son opérateur ; certains champs lui sont masqués, et les RMU ne lui sont pas montrés (voir plus bas).
- **Activé sans périmètre ni opérateur** : droits de contact seulement (\*).

(\*) Droits de contact : un user non-agent qui figure comme contact (même email) dans la version affichée d'une structure finalisée lit cette structure, sans validation préalable. Avant la finalisation, les contacts n'ont été saisis que par l'opérateur et ne donnent rien. Seulement si `CONTACT_ACCESS_ENABLED=true`.

À noter pour les **emails** : users et contacts écrits sans espaces et en minuscules (`normalizeEmail`, `contactApiSchema`), puis comparés tels quels.

### Ce que couvre un binôme

Les droits d'un agent sont la lecture nationale, calculée, et les binômes de son périmètre ; ceux d'un opérateur sont ses binômes personnels. Les binômes s'additionnent, aucun ne restreint : sur une structure, le rôle le plus fort qui la couvre s'applique.

Trois rôles :

- **Lecteur** : voit ;
- **Éditeur** : droits Lecteur + renseigne les fiches ;
- **Admin** : droits Éditeur + gère les accès.

Zones :

- **Structures** : national = toutes ; région ou département = celles dont le département administratif est dans la zone ; structure = celle-là.
- **CPOM** : national = tous ; région ou département = ceux dont au moins un département est dans la zone, plus les CPOM régionaux de la région ; structure = ceux liés à cette structure.
- **Tarification** : droit d'édition sur la structure, binômes nationaux exclus (voir [Messagerie](messagerie.md)).
- **Opérateur** : tout est en plus restreint à son `operateurId`.

Une fiche hors périmètre renvoie une 404, pas une 403, pour ne pas révéler qu'elle existe ; une écriture sans droit renvoie une 403 et une requête sans session une 401.

## Choix et raisons

- **Périmètre ≠ binôme** : un périmètre (agents) est partagé par plusieurs agents et porte un nom métier ; un binôme d'opérateur est personnel et cumulable.
- **Lecture nationale calculée, écriture portée par le périmètre** : la lecture nationale vaut pour tous les agents et n'est recopiée nulle part. Ce qui distingue un périmètre est une donnée : un périmètre `EDITEUR` ou sur plusieurs zones ne demandera pas de code.
- **Statut déduit des rattachements** : agent = périmètre, opérateur = `operateurId`. Pas de `isAgent` qui pourrait contredire le périmètre.
- **Email patterns abandonnés** : par simplicité, pas de rattachement automatique par domaine d'email.
- **`isActivated` + `deactivatedAt`** : distingue « jamais activé » (écran de demande) de « désactivé » (affiché comme tel).
- **`scope` explicite** : un binôme sans cible ne donne rien, jamais tout.
- **Région distincte du département** : couvrir une région revient à couvrir ses départements, mais le métier distingue les deux niveaux : un binôme régional couvre aussi les CPOM régionaux, et la messagerie sépare DREETS et DDETS (signature des messages, notifications réservées aux périmètres départementaux).
- **Suppressions** : supprimer une zone, une structure ou un périmètre supprime ses binômes (`Cascade`) ; un périmètre qui a des agents ne se supprime pas (`Restrict`), un opérateur qui a des users non plus.

## Pages et menu par profil

Les données sont filtrées par CASL (`rules.ts`) ; les pages, par `canAccessPage` (`lib/casl/pages.ts`), que le proxy consulte avant toute page ProConnect :

- **Agent** : toutes les pages ; les transformations demandent en plus un droit d'écriture (`update Structure`), comme leur API, et la création ou la modification d'un CPOM (`/cpoms/ajout`, `/cpoms/[id]/ajout`, `/cpoms/[id]/modification`) un droit `update Cpom`. Une transformation existante ne s'ouvre que si elle touche un département de son périmètre d'écriture (`getReadableTransformation`, même règle que le tableau de bord), et le lien « Extension, contraction ou fermeture » d'une fiche ne s'affiche que s'il peut modifier cette structure.
- **User opérateur** (`isOperateurUser`, partagé par `pages.ts` et `rules.ts`) : la session ne porte `operateurId` que pour un compte activé ; en attente, il n'a que ses droits de contact. Il lit les structures, les CPOM et les statistiques (`operateurPages`), filtrés sur son opérateur par CASL, et sa fiche opérateur sans ses pages de modification. Les statistiques et la cartographie n'incluent pas les RMU (`canReadRmu`) : le service omet `rmu` et le front masque la section quand elle est absente, export PDF et onglet de l'export tableur compris. Pas encore de tableau de bord : `/` le renvoie vers `/structures` ; les autres pages (ressources, liste des opérateurs, transformations, création et modification de CPOM) vers la 404.
- **Contact sans opérateur rattaché** : les structures seulement.
- **Chemin absent des listes** : refusé à tous.

Champs masqués sur la fiche structure :

- **Non-agents** : commentaires des budgets, de la structure comme de ses CPOM (`hideAgentOnlyFields`), et ceux des budgets sur la fiche CPOM (`getCpomById`). Le reste de la fiche est visible, CPOM compris, mais l'historique ne renvoie pas vers la page du CPOM pour le moment.
- **Sans droit d'écriture sur la structure**, agent ou non : notes et rue des adresses (`getReadableNotes`, `getReadableAdresses`), car l'adresse d'un lieu d'hébergement est sensible. Le code postal et la commune restent affichés.
- **Agents éditeurs seulement** : notes, et bandeaux « Je finalise la création » et « J'actualise cette structure », dont les pages sont gardées par `ModificationGuard`. Aujourd'hui seuls les agents reçoivent `update Structure`, le droit d'écriture suffit donc.

Un contact a exactement les droits d'un user opérateur lecteur sur les structures où il figure.

La fiche opérateur vérifie aussi la règle `read Operateur` (`getOperateur`) : un non-agent ne lit que son opérateur, même sans passer par le proxy. Le menu (`menu.util.ts`) et les liens de la fiche opérateur filtrent leurs entrées avec `canAccessPage` : ouvrir ou fermer une page dans `pages.ts` suffit. « Paramètres » reste derrière son flag, hors de `pages.ts`.

`/api/statistiques` et `/api/statistiques/cartographie` répondent 403 à qui ne peut pas lire les statistiques (`canReadStatistiques`).

### Entités lisibles : lien direct et statistiques

Le layout `(with-menu)` calcule les structures et les CPOM lisibles (`getReadableStructureIds`, `getReadableCpomIds`) et les passe au menu. Agents et superadmins lisent tout (`hasNationalRead`) : rien n'est requêté. Sinon, les structures comptées sont celles de la liste d'un non-agent (visibles et finalisées, fermées comprises), sans les filtres du header. La règle vaut pour tous les profils :

- une seule structure : « Voir la structure » mène à sa fiche ; un seul CPOM : « Voir le CPOM » mène au sien ; aucun CPOM : l'entrée est masquée. Les listes restent accessibles par leur URL ;
- statistiques : un user opérateur doit lire au moins deux structures (`MIN_STRUCTURES_FOR_STATISTIQUES`). Ce contrôle demande une requête : il ne vit pas dans `canAccessPage`, que le proxy appelle à chaque page, mais dans le menu, dans le layout `/statistiques` (404) et dans les routes API (403), tous via `canReadStatistiques`.

Le menu est calculé au chargement de la page : une structure finalisée ou un binôme ajouté n'y apparaît qu'au chargement suivant. Le tableau de bord et la liste des opérateurs n'ont pas d'API, leurs pages appellent les services directement.

## Avant d'activer les contacts

`CONTACT_ACCESS_ENABLED=true` ouvre l'application à des non-agents, sans validation préalable. Ouverture prévue après #1742, qui limite ce qu'un non-agent voit sur la fiche structure et ferme aux non-agents les pages réservées aux agents et l'API des statistiques. Avant, fermer aussi ce qui reste ouvert à toute session : fichiers et suggestions d'opérateurs.

## Reprise et mise en prod

Mise en prod du basculement :

1. sur #1773, lancer `20261104-reset-agents` (dry-run puis réel) et conserver sa sortie, seule trace des anciens binômes. Le document ne contient que des départements et des régions : les éditeurs nationaux, tous absents, restent actifs dans le périmètre national « Lecture nationale » (aucun binôme), donc en lecture nationale seule. Relancé après la bascule, le script les y laisse ;
2. déployer #1774 : la migration supprime `EmailPattern`, `User.emailPatternId` et `User.isAgent` ;
3. lancer `yarn one-off 20261104-clean-grants-and-emails [--dry-run]` : supprime les binômes sans user ni périmètre (anciens patterns) et les binômes personnels des agents, normalise les emails des users et des contacts. Entre 2 et 3, les binômes des agents sont déjà ignorés ; seuls les contacts à l'email en majuscules perdent leurs droits.

## Gestion des comptes

Un superadmin gère les comptes dans **Paramètres → Gérer les comptes et accès** (`/parametres/acces`, règle CASL `canManageAgents`, sujet `User`) : agents, opérateurs et comptes en attente. Les superadmins n'y figurent pas.

- **Périmètre** : départemental ou régional, un binôme `ADMIN` sur sa zone, nom unique (« DDETS Finistère »). Deux périmètres peuvent couvrir la même zone : c'est signalé, pas interdit.
- **Agent** : toujours rattaché à un périmètre, à la validation comme à la réactivation.
- **Opérateur** : un opérateur et ses binômes. Un binôme déjà couvert par un droit égal ou supérieur sur une zone plus large est refusé, il n'ajouterait rien.
- **En attente** : tout user connecté sans accès. Avec un périmètre ou un opérateur, c'est une demande, validée ou refusée sur sa fiche ; sans, il est affecté comme agent ou opérateur. Un contact de structure garde ses droits de contact tant qu'il n'est pas refusé.
- **Refuser ou désactiver** : même effet (`isActivated = false`, `deactivatedAt`). Rien n'est supprimé : l'historique reste rattaché, le périmètre ou l'opérateur est conservé pour une réactivation, et un utilisateur refusé reste affectable.
- **Ajout par email** : compte créé activé, droits dès la première connexion. Un utilisateur en attente ou refusé est rattaché plutôt que dupliqué (`getAttachableAccount`) ; tout autre compte existant est refusé (409).
- **Traçabilité** : chaque changement d'accès est tracé dans `UserAction` (`AGENT_ACCESS` ou `OPERATEUR_ACCESS`, `details` : `targetUserId`, `from`, `to`), chaque création de périmètre aussi (`PERIMETER_CREATION`, `details` : `perimeterId`, `name`).

## Reste à faire

1. **Gestion des accès** :
   - écran de demande d'accès après ProConnect ;
   - création d'accès par les agents admin et par les opérateurs (les superadmins le font déjà depuis Paramètres) ;
   - API de gestion des binômes : un seul propriétaire, cible conforme au `scope`, hiérarchie stricte, refus d'un binôme déjà couvert par un droit égal ou supérieur sur une zone englobante (écriture Bretagne ⇒ pas d'écriture Finistère) ;
   - un admin ajoute ou retire un binôme dont la cible est dans son périmètre d'admin ; un admin opérateur ne gère que les users de son opérateur ;
   - désactivation par un admin qui couvre **tous** les binômes du user (inclusion complète) ; un agent national n'est géré que par un superadmin ;
   - affichage de la désactivation dans la messagerie.
2. **Ouverture aux opérateurs** :
   - authentification via ProConnect, seul accès depuis la suppression du formulaire opérateur par mot de passe ;
   - initialisation des structures sans formulaire de finalisation ni transformation `CREATION` (36 au 27/11/2026, hors PRAHDA et NH) : invisibles et `A_INITIALISER` depuis la suppression du formulaire opérateur, il faut un point d'entrée qui crée leur formulaire de finalisation ;
   - fiche opérateur (#1742) ;
   - écriture par leurs binômes éditeur / admin, restreinte à leur opérateur, selon la matrice validée par le métier. Les notes restent réservées aux agents éditeurs : leur ajouter alors la condition `isAgent`. Un opérateur éditeur verra en revanche l'adresse complète.
3. **Périmètres en écriture seule** (`EDITEUR`), si le besoin se présente : un binôme `EDITEUR` sur le périmètre suffit.

### Points d'attention restants

- **CPOM chargé sans ses champs de périmètre** : la règle CPOM lit `departements`, `structures`, `granularity` et `regionId` (`cpomScopeSelect`). Sans l'un d'eux, l'accès est refusé en silence.
- **Pas de contrainte en base** sur `Grant` (un seul propriétaire, user ou périmètre ; pas de binôme `NATIONAL` ou `STRUCTURE` sur un périmètre) ni sur `User` (périmètre et opérateur à la fois) : la cohérence est vérifiée par le one-off de reprise, puis par la gestion des accès.
- **Maisons mères et filiales** (`Operateur.parentId`) : non géré. **Un user sur deux opérateurs** : exclu.
- **Non filtré en lecture** : fiche opérateur, fichiers (`/api/files`, ouverts à toute session), moyenne départementale d'activité, vues `reporting` / Metabase.
- **`ADMIN` = `EDITEUR`** tant que la gestion des accès n'existe pas.
