import { cache } from "react";

import { recomputeAnomaliesSafely } from "@/app/api/anomalies/anomalie.service";
import { DomainError } from "@/app/utils/domain-error.util";
import { paginateWithTotal } from "@/app/utils/list.util";
import { getNow } from "@/app/utils/now.util";
import {
  getMostRecentMillesime,
  isStructureAutorisee,
  isStructureSubventionnee,
} from "@/app/utils/structure.util";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { Prisma, Structure } from "@/generated/prisma/client";
import {
  type AppAbility,
  canAbilityReadStructure,
  canDoOnStructure,
  defineAbilityFor,
  getReadableStructureWhere,
  getStructurePageAction,
  isAgent,
  type StructureScope,
} from "@/lib/casl";
import { FormApiType } from "@/schemas/api/form.schema";
import {
  StructureAgentUpdateApiType,
  StructureApiRead,
  StructureByOperateurActualisationApiType,
  StructureByOperateurUpdateApiType,
} from "@/schemas/api/structure.schema";
import { SessionUser } from "@/types/global";
import { READABLE_IDS_SAMPLE_SIZE } from "@/types/readable-ids.type";
import { PublicType } from "@/types/structure.type";
import {
  CommunePoints,
  type SearchProps,
  StructureListItem,
  StructureMapPoint,
} from "@/types/structure-list.type";
import { recursivelySerializeForClient } from "@/utils-server/serialization.server.util";

import { processActivitesForStructure } from "../activites/activite.util";
import {
  buildAdresseAdministrativeComplete,
  getAdressesApiRead,
} from "../adresses/adresse.util";
import { locateAdresses } from "../adresses/ban.service";
import { getAntennesApiRead } from "../antennes/antenne.util";
import { getDnaStructuresApiRead } from "../dna-structures/dna-structure.util";
import { resolveFilters } from "../filters/filters.service";
import { getStructureFinessesApiRead } from "../finesses/finess.util";
import { getActualisationFormSlug } from "../forms/form.constants";
import { resolveTypologiesPlacesAutorisees } from "../structure-typologies/structure-typologie.util";
import type { StructureVersionDbDetails } from "../structure-versions/structure-version.db.type";
import {
  resolveCurrentVersion,
  resolveDisplayVersion,
} from "../structure-versions/structure-version.util";
import { VERSIONED_FIELD_KEYS } from "./structure.constants";
import {
  finalisedStructureWhere,
  ResolvedStructureDetails,
  StructureDbDetails,
  StructureDbList,
  StructureDbOperateur,
} from "./structure.db.type";
import {
  findAllStructures,
  findOne,
  findOneOperateur,
  findStructureIds,
  findStructuresByIds,
  findStructureScope,
  findStructureVersionAdresses,
  findValidatedActualisationForm,
  updateOne,
} from "./structure.repository";
import {
  buildCommunePoints,
  buildStructureHistory,
  buildStructureListItem,
  buildUpcomingTransformations,
  computeStructureListRow,
  filterStructureRows,
  getAdresseAdministrativeCoordinates,
  getCpomStructuresWithDates,
  getCurrentPlacesAutorisees,
  getCurrentPlacesLogementsSociaux,
  getCurrentPlacesQpv,
  getDatesConvention,
  getDatesPeriodeAutorisation,
  getFermetureHistory,
  getOperateurLabel,
  getReadableAdresses,
  getReadableNotes,
  getTypeBati,
  hideAgentOnlyFields,
  isStructureClosed,
  isStructureFinalised,
  isStructureInCpom,
  isStructureInCpomPerYear,
  sortStructureRows,
  StructureListComputedRow,
} from "./structure.util";

export const updateStructureAgent = async (
  structure: StructureAgentUpdateApiType
): Promise<Structure> => {
  const [coordinates, locatedStructure] = await Promise.all([
    getAdresseAdministrativeCoordinates(structure),
    locateAdresses(structure),
  ]);
  return await updateStructureAndRecomputeAnomalies(
    {
      ...locatedStructure,
      ...coordinates,
    },
    false
  );
};

export const updateActualisation = async (
  structure: StructureAgentUpdateApiType,
  year: number
): Promise<Structure> => {
  const alreadyValidated = await findValidatedActualisationForm(
    structure.id,
    getActualisationFormSlug(year)
  );
  if (alreadyValidated) {
    throw new DomainError(
      `Structure ${structure.id} déjà actualisée pour ${year}`,
      409
    );
  }

  return updateStructureAndRecomputeAnomalies(
    await locateAdresses(structure),
    false,
    { skipActesOrphanDelete: true }
  );
};
export const updateStructureByOperateur = async (
  structure: StructureByOperateurUpdateApiType,
  scope: StructureScope
): Promise<Structure> => {
  if (
    structure.departementAdministratif !== undefined &&
    structure.departementAdministratif !== scope.departementAdministratif
  ) {
    throw new DomainError(
      "Le département administratif d'une structure ne peut être modifié que par un agent",
      400
    );
  }
  return updateStructureAgent(structure);
};

export const updateActualisationByOperateur = async (
  structure: StructureByOperateurActualisationApiType,
  year: number,
  user: SessionUser,
  scope: StructureScope
): Promise<Structure> =>
  updateActualisation(
    {
      ...structure,
      forms: restrictToOperateurActualisationSteps(
        structure.forms,
        year,
        user,
        scope
      ),
    },
    year
  );

const restrictToOperateurActualisationSteps = (
  forms: FormApiType[] | undefined,
  year: number,
  user: SessionUser,
  scope: StructureScope
): FormApiType[] | undefined =>
  forms
    ?.filter(
      (form) => form.formDefinition.slug === getActualisationFormSlug(year)
    )
    .map((form) => ({
      ...form,
      status: false,
      formSteps: form.formSteps.filter((formStep) => {
        const action = getStructurePageAction(
          "actualisation",
          formStep.stepDefinition.slug
        );
        return action !== "update" && canDoOnStructure(user, action, scope);
      }),
    }));

export const updateStructureOperateur = async (
  structure: StructureAgentUpdateApiType
): Promise<Structure> => {
  const [coordinates, locatedStructure] = await Promise.all([
    getAdresseAdministrativeCoordinates(structure),
    locateAdresses(structure),
  ]);
  return await updateStructureAndRecomputeAnomalies(
    {
      ...locatedStructure,
      ...coordinates,
    },
    true
  );
};

// Le recalcul suit le commit et n'est jamais dans la transaction d'écriture.
const updateStructureAndRecomputeAnomalies = async (
  ...args: Parameters<typeof updateOne>
): Promise<Structure> => {
  const updated = await updateOne(...args);
  await recomputeAnomaliesSafely(updated.id);

  return updated;
};

const getRequestNow = cache((): Date => getNow());

const computeAllStructureRows = async (
  where: Prisma.StructureWhereInput
): Promise<StructureListComputedRow[]> => {
  const now = getRequestNow();
  const structures = await findAllStructures(where);
  const currentVersions = structures.map((structure) =>
    resolveCurrentVersion(structure.structureVersions, now)
  );
  const versionsAdresses = await findStructureVersionAdresses(
    currentVersions.flatMap((version) => (version ? [version.id] : []))
  );
  const adressesByVersionId = new Map(
    versionsAdresses.map((version) => [version.id, version.adresses])
  );

  return structures
    .map((structure, index) =>
      computeStructureListRow(
        structure,
        currentVersions[index],
        now,
        adressesByVersionId.get(currentVersions[index]?.id ?? 0) ?? []
      )
    )
    .filter((row): row is StructureListComputedRow => row !== null);
};

// Mémoïsé sur la référence de props : la page construit une seule query et la
// passe à chaque Suspense, donc compteur, tableau et carte partagent le cache
const getSortedStructureRows = cache(
  async (props: SearchProps): Promise<StructureListComputedRow[]> =>
    filterAndSortStructureRows(
      await computeAllStructureRows(getReadableStructureWhere(props.user)),
      {
        ...props,
        isFinalised: props.isFinalised || isNonAgent(props.user),
      }
    )
);

const filterAndSortStructureRows = async (
  rows: StructureListComputedRow[],
  props: SearchProps
): Promise<StructureListComputedRow[]> => {
  const filtered = filterStructureRows(
    rows,
    props,
    await resolveFilters(props),
    { includeNonVisible: Boolean(props.selection) }
  );

  return sortStructureRows(
    filtered,
    props.column ?? "departementAdministratif",
    props.direction ?? "asc"
  );
};

export const getReadableStructureIdsSample = async (
  user: SessionUser
): Promise<number[]> => {
  const structures = await findStructureIds(
    {
      AND: [
        getReadableStructureWhere(user),
        finalisedStructureWhere(getRequestNow()),
      ],
    },
    READABLE_IDS_SAMPLE_SIZE
  );
  return structures.map((structure) => structure.id);
};

export const getStructuresTotal = async (props: SearchProps): Promise<number> =>
  (await getSortedStructureRows(props)).length;

export const getStructureMapPoints = cache(
  async (props: SearchProps): Promise<StructureMapPoint[]> => {
    const sorted = await getSortedStructureRows(props);

    return sorted.flatMap((row) =>
      row.latitude === null || row.longitude === null
        ? []
        : [
            {
              id: row.id,
              latitude: row.latitude.toString(),
              longitude: row.longitude.toString(),
            },
          ]
    );
  }
);

export const getCommunePoints = cache(
  async (props: SearchProps): Promise<CommunePoints> =>
    buildCommunePoints(await getSortedStructureRows(props))
);

export const getStructureListItems = async (
  props: SearchProps
): Promise<{ structures: StructureListItem[]; totalStructures: number }> => {
  const sorted = await getSortedStructureRows(props);
  const { total: totalStructures, rows: pageRows } = paginateWithTotal(
    sorted,
    props.page,
    DEFAULT_PAGE_SIZE
  );

  return {
    structures: pageRows.map(buildStructureListItem),
    totalStructures,
  };
};

export const getFullStructures = async (
  props: SearchProps
): Promise<FullStructures> =>
  buildFullStructures(await getSortedStructureRows(props), props);

export const getFullStructuresForOperateur = async (
  props: SearchProps
): Promise<FullStructures> =>
  buildFullStructures(
    await filterAndSortStructureRows(await computeAllStructureRows({}), props),
    props
  );

const buildFullStructures = async (
  sorted: StructureListComputedRow[],
  props: SearchProps
): Promise<FullStructures> => {
  const now = getRequestNow();

  const { total: totalStructures, rows: pageRows } = props.selection
    ? { total: sorted.length, rows: sorted }
    : paginateWithTotal(sorted, props.page, DEFAULT_PAGE_SIZE);

  const dbStructures = await findStructuresByIds(
    pageRows.map((row) => row.id),
    pageRows.map((row) => row.currentVersionId)
  );
  const dbStructuresById = new Map(
    dbStructures.map((dbStructure) => [dbStructure.id, dbStructure])
  );

  const structures = pageRows
    .map((row) => {
      const dbStructure = dbStructuresById.get(row.id);
      if (!dbStructure) {
        return undefined;
      }
      const currentVersion = dbStructure.structureVersions[0];
      const resolvedStructure = currentVersion
        ? mergeStructureWithVersion(dbStructure, currentVersion)
        : dbStructure;
      const structure = dbStructureToApiRead(resolvedStructure, now, {
        isFinalised: row.isFinalised,
        simple: true,
      });
      structure.currentPlaces.placesAutorisees = row.placesAutorisees ?? 0;
      structure.adresses = getReadableAdresses(structure, props.user);
      structure.notes = null;
      if (row.isClosed) {
        structure.history = getFermetureHistory(row);
      }
      return isNonAgent(props.user)
        ? hideAgentOnlyFields(structure)
        : structure;
    })
    .filter(
      (structure): structure is StructureApiRead => structure !== undefined
    );

  return { structures, totalStructures };
};

type FullStructures = {
  structures: StructureApiRead[];
  totalStructures: number;
};

export const getResolvedStructure = async (
  id: number,
  now: Date = getNow()
): Promise<ResolvedStructureDetails | null> => {
  const dbStructure = await findOne(id);
  if (!dbStructure) {
    return null;
  }
  const displayVersion = resolveDisplayVersion(
    dbStructure.structureVersions,
    now
  );
  if (!displayVersion) {
    throw new Error(`Aucune version affichable pour la structure ${id}`);
  }
  return mergeStructureWithVersion(dbStructure, displayVersion);
};

export const getFullStructure = async (
  id: number,
  user: SessionUser | undefined
): Promise<StructureApiRead | null> => {
  const now = getNow();
  const resolvedDbStructure = await getResolvedStructure(id, now);
  const ability = defineAbilityFor(user);

  if (
    !resolvedDbStructure ||
    !canAbilityReadStructure(ability, resolvedDbStructure)
  ) {
    return null;
  }

  const isFinalised = isStructureFinalised(resolvedDbStructure, now);
  if (!isFinalised && isNonAgent(user)) {
    return null;
  }

  const structure = dbStructureToApiRead(resolvedDbStructure, now, {
    isFinalised,
    ability,
  });
  structure.adresses = getReadableAdresses(structure, user);
  structure.notes = getReadableNotes(structure, user);

  return isNonAgent(user) ? hideAgentOnlyFields(structure) : structure;
};

export const getStructureForOperateur = async (
  id: number
): Promise<StructureDbOperateur | null> => findOneOperateur(id);

export const getStructureScope = (id: number): Promise<StructureScope> =>
  findStructureScope(id);

export const mergeStructureWithVersion = <T>(
  dbStructure: T,
  version: Record<(typeof VERSIONED_FIELD_KEYS)[number], unknown>
): T &
  Pick<StructureVersionDbDetails, (typeof VERSIONED_FIELD_KEYS)[number]> => {
  const versionedOverlay = Object.fromEntries(
    VERSIONED_FIELD_KEYS.map((key) => [key, version[key]])
  ) as Pick<StructureVersionDbDetails, (typeof VERSIONED_FIELD_KEYS)[number]>;
  return { ...dbStructure, ...versionedOverlay };
};

const dbStructureToApiRead = (
  dbStructure: (StructureDbDetails | StructureDbList) &
    Partial<
      Pick<StructureVersionDbDetails, (typeof VERSIONED_FIELD_KEYS)[number]>
    >,
  now: Date,
  {
    isFinalised,
    simple = false,
    ability,
  }: { isFinalised: boolean; simple?: boolean; ability?: AppAbility }
): StructureApiRead => {
  const [debutConvention, finConvention] = getDatesConvention(dbStructure);
  const [debutPeriodeAutorisation, finPeriodeAutorisation] =
    getDatesPeriodeAutorisation(dbStructure);
  const allActivites = simple
    ? []
    : (dbStructure as ResolvedStructureDetails).dnaStructures.flatMap(
        (dnaStructure) => dnaStructure.dna.activites
      );
  const activites = processActivitesForStructure(allActivites);

  const aggregatedEIGs = simple
    ? []
    : (dbStructure as ResolvedStructureDetails).dnaStructures
        .flatMap(
          (dnaStructure) => dnaStructure.dna.evenementsIndesirablesGraves
        )
        .sort((firstEvenement, secondEvenement) => {
          const firstTimestamp = new Date(
            firstEvenement.evenementDate
          ).getTime();
          const secondTimestamp = new Date(
            secondEvenement.evenementDate
          ).getTime();

          return secondTimestamp - firstTimestamp;
        });

  const antennes = getAntennesApiRead(
    (dbStructure as ResolvedStructureDetails).antennes
  );
  const dnaStructures = getDnaStructuresApiRead(
    (dbStructure as ResolvedStructureDetails).dnaStructures
  );
  const structureFinesses = getStructureFinessesApiRead(
    (dbStructure as ResolvedStructureDetails).structureFinesses
  );
  const adresses = getAdressesApiRead(
    (dbStructure as ResolvedStructureDetails).adresses
  );
  const adresseAdministrativeComplete =
    buildAdresseAdministrativeComplete(dbStructure);
  const typeBati = getTypeBati(dbStructure);

  const latestTypologie = getMostRecentMillesime(
    dbStructure.structureTypologies,
    { currentYear: now.getFullYear() }
  );
  const lgbt = (latestTypologie?.lgbt ?? 0) > 0;
  const fvvTeh = (latestTypologie?.fvvTeh ?? 0) > 0;

  const isMultiAntenne = (antennes?.length ?? 0) > 0;
  const isMultiDna =
    (dnaStructures?.length ?? 0) > 1 || (structureFinesses?.length ?? 0) > 1;

  const cpomStructures = getCpomStructuresWithDates(dbStructure, now, ability);

  const history = simple
    ? undefined
    : buildStructureHistory(
        dbStructure as StructureDbDetails,
        cpomStructures ?? [],
        now
      );

  const upcomingTransformations = simple
    ? undefined
    : buildUpcomingTransformations(dbStructure as StructureDbDetails, now);

  const structureTypologies = simple
    ? (dbStructure.structureTypologies ?? [])
    : resolveTypologiesPlacesAutorisees(
        dbStructure.structureTypologies ?? [],
        (dbStructure as StructureDbDetails).structureVersions ?? [],
        now
      );

  const currentVersion = simple
    ? undefined
    : resolveCurrentVersion(
        (dbStructure as StructureDbDetails).structureVersions ?? [],
        now
      );

  const isCurrentVersionFromTransformation =
    currentVersion?.structureVersionTransformationId != null;

  return recursivelySerializeForClient({
    ...dbStructure,
    structureTypologies,
    debutConvention,
    finConvention,
    debutPeriodeAutorisation,
    finPeriodeAutorisation,
    cpomStructures,
    history,
    upcomingTransformations,
    latitude: dbStructure.latitude?.toString(),
    longitude: dbStructure.longitude?.toString(),
    activites,
    evenementsIndesirablesGraves: aggregatedEIGs,
    operateurLabel: getOperateurLabel(dbStructure),
    isAutorisee: isStructureAutorisee(dbStructure.type),
    isSubventionnee: isStructureSubventionnee(dbStructure.type),
    currentPlaces: {
      placesAutorisees: getCurrentPlacesAutorisees(dbStructure),
      qpv: getCurrentPlacesQpv(dbStructure),
      logementsSociaux: getCurrentPlacesLogementsSociaux(dbStructure),
    },
    // Total autorisé porté par la version, à ne pas confondre avec
    // currentPlaces.placesAutorisees qui somme les adresses.
    placesAutorisees: currentVersion?.placesAutorisees ?? null,
    anomalies: "anomalies" in dbStructure ? dbStructure.anomalies : [],
    isInCpom: isStructureInCpom(dbStructure),
    isInCpomPerYear: isStructureInCpomPerYear(dbStructure),
    nom: dbStructure.nom ?? "",
    operateur: dbStructure.operateur ?? undefined,
    date303: dbStructure.date303 ?? undefined,
    public: dbStructure.public
      ? PublicType[dbStructure.public as string as keyof typeof PublicType]
      : undefined,
    adresseAdministrative: dbStructure.adresseAdministrative ?? "",
    codePostalAdministratif: dbStructure.codePostalAdministratif ?? "",
    communeAdministrative: dbStructure.communeAdministrative ?? "",
    departementAdministratif: dbStructure.departementAdministratif ?? "",
    contacts: (dbStructure as ResolvedStructureDetails).contacts ?? [],
    documentsFinanciers:
      (dbStructure as StructureDbDetails).documentsFinanciers ?? [],
    adresseAdministrativeComplete,
    isMultiAntenne,
    isMultiDna,
    typeBati,
    lgbt,
    fvvTeh,
    antennes,
    dnaStructures,
    structureFinesses,
    adresses,
    isFinalised,
    isClosed: isStructureClosed(dbStructure, now),
    isCurrentVersionFromTransformation,
    structureVersions: undefined,
  }) as StructureApiRead;
};

const isNonAgent = (user: SessionUser | undefined): boolean => !isAgent(user);
