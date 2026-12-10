import { endOfMonthUtcFromMonthKey, toMonthKey } from "@/app/utils/date.util";
import {
  aggregateValues,
  NumericAggregation,
  ratio,
} from "@/app/utils/math.util";
import {
  roundStatsNumber,
  roundStatsRate,
} from "@/app/utils/statistiques-format.util";
import {
  isStructureEligibleForActiviteIndisponibilite,
  isStructureEligibleForActivitePresencesIndues,
} from "@/app/utils/structure.util";
import {
  ActiviteByMonthStat,
  ActiviteSummaryStat,
  StatistiqueApiRead,
} from "@/schemas/api/statistique.schema";

import type {
  StatistiqueDbActivite,
  StatistiqueDbStructure,
  StatistiquesActiviteByMonthContext,
  StatistiquesActiviteSummaryContext,
  StatistiquesContext,
} from "../statistiques.db.type";
import {
  lookupActiveStructureIds,
  resolveDnaEventStructureIds,
} from "../statistiques.util";

type ActiviteTotals = {
  placesEnregistreesDna: number;
  placesOccupees: number;
  placesAutoriseesHorsCaes: number;
  placesIndisponibles: number;
  placesAutoriseesHorsCaesEtCph: number;
  presencesInduesBPI: number;
  presencesInduesDeboutees: number;
  desinsectisation: number;
  remiseEnEtat: number;
  sousOccupation: number;
  travaux: number;
};

const emptyActiviteTotals = (): ActiviteTotals => ({
  placesEnregistreesDna: 0,
  placesOccupees: 0,
  placesAutoriseesHorsCaes: 0,
  placesIndisponibles: 0,
  placesAutoriseesHorsCaesEtCph: 0,
  presencesInduesBPI: 0,
  presencesInduesDeboutees: 0,
  desinsectisation: 0,
  remiseEnEtat: 0,
  sousOccupation: 0,
  travaux: 0,
});

const toActiviteSummary = (totals: ActiviteTotals): ActiviteSummaryStat => {
  const presencesInduesTotal =
    totals.presencesInduesBPI + totals.presencesInduesDeboutees;

  return {
    placesEnregistreesDna: totals.placesEnregistreesDna,
    placesOccupees: totals.placesOccupees,
    placesIndisponibles: totals.placesIndisponibles,
    placesDisponibles:
      totals.placesAutoriseesHorsCaes - totals.placesIndisponibles,
    placesCaes: totals.placesEnregistreesDna - totals.placesAutoriseesHorsCaes,
    tauxIndisponibilite: roundStatsRate(
      ratio(totals.placesIndisponibles, totals.placesAutoriseesHorsCaes)
    ),
    motifsIndisponibilite: {
      desinsectisation: totals.desinsectisation,
      remiseEnEtat: totals.remiseEnEtat,
      sousOccupation: totals.sousOccupation,
      travaux: totals.travaux,
    },
    presencesInduesBPI: totals.presencesInduesBPI,
    tauxPresencesInduesBPI: roundStatsRate(
      ratio(totals.presencesInduesBPI, totals.placesAutoriseesHorsCaesEtCph)
    ),
    presencesInduesDeboutees: totals.presencesInduesDeboutees,
    tauxPresencesInduesDeboutees: roundStatsRate(
      ratio(
        totals.presencesInduesDeboutees,
        totals.placesAutoriseesHorsCaesEtCph
      )
    ),
    presencesInduesTotal,
    tauxPresencesInduesTotal: roundStatsRate(
      ratio(presencesInduesTotal, totals.placesAutoriseesHorsCaesEtCph)
    ),
  };
};

const toActiviteByMonthStat = (
  monthKey: string,
  totals: ActiviteTotals
): ActiviteByMonthStat => {
  const summary = toActiviteSummary(totals);

  return {
    date: endOfMonthUtcFromMonthKey(monthKey),
    placesEnregistreesDna: summary.placesEnregistreesDna,
    placesOccupees: summary.placesOccupees,
    placesIndisponibles: summary.placesIndisponibles,
    tauxIndisponibilite: summary.tauxIndisponibilite,
    presencesInduesBPI: summary.presencesInduesBPI,
    tauxPresencesInduesBPI: summary.tauxPresencesInduesBPI,
    presencesInduesDeboutees: summary.presencesInduesDeboutees,
    tauxPresencesInduesDeboutees: summary.tauxPresencesInduesDeboutees,
    presencesInduesTotal: summary.presencesInduesTotal,
    tauxPresencesInduesTotal: summary.tauxPresencesInduesTotal,
  };
};

const resolveActiviteStructureIds = (
  activite: StatistiqueDbActivite,
  resolveDnaStructureIds: StatistiquesContext["resolveDnaStructureIds"],
  structureIdsInScope: Set<number>
): number[] => {
  if (!activite.dnaCode || !activite.date) {
    return [];
  }

  return resolveDnaEventStructureIds(
    resolveDnaStructureIds,
    activite.dnaCode,
    new Date(activite.date),
    structureIdsInScope
  );
};

const accumulateActivite = (
  totals: ActiviteTotals,
  activite: StatistiqueDbActivite,
  structureIds: number[],
  structureTypeById: Map<number, StatistiqueDbStructure["type"]>
): void => {
  const placesAutorisees = activite.placesAutorisees ?? 0;

  totals.placesEnregistreesDna += placesAutorisees;
  totals.placesOccupees += activite.placesOccupees ?? 0;

  // Exclusion CAES
  if (
    structureIds.some((structureId) =>
      isStructureEligibleForActiviteIndisponibilite(
        structureTypeById.get(structureId)
      )
    )
  ) {
    totals.placesAutoriseesHorsCaes += placesAutorisees;
    totals.placesIndisponibles += activite.placesIndisponibles ?? 0;
    totals.desinsectisation += activite.desinsectisation ?? 0;
    totals.remiseEnEtat += activite.remiseEnEtat ?? 0;
    totals.sousOccupation += activite.sousOccupation ?? 0;
    totals.travaux += activite.travaux ?? 0;
  }

  if (
    structureIds.some((structureId) =>
      isStructureEligibleForActivitePresencesIndues(
        structureTypeById.get(structureId)
      )
    )
  ) {
    totals.placesAutoriseesHorsCaesEtCph += placesAutorisees;
    totals.presencesInduesBPI += activite.presencesInduesBPI ?? 0;
    totals.presencesInduesDeboutees += activite.presencesInduesDeboutees ?? 0;
  }
};

type LatestActivites = {
  monthKey: string;
  activiteByDnaCode: Map<string, StatistiqueDbActivite>;
};

/** Dernier mois déclaré par structure, avec une activité par DNA rattaché à la structure ce mois-là. */
const buildLatestActivitesByStructureId = (
  activites: StatistiqueDbActivite[],
  resolveDnaStructureIds: StatistiquesContext["resolveDnaStructureIds"],
  structureIdsInScope: Set<number>
): Map<number, LatestActivites> => {
  const latestByStructureId = new Map<number, LatestActivites>();

  for (const activite of [...activites].sort(
    (activiteA, activiteB) =>
      new Date(activiteB.date).getTime() - new Date(activiteA.date).getTime()
  )) {
    if (!activite.dnaCode) {
      continue;
    }
    const monthKey = toMonthKey(new Date(activite.date));

    for (const structureId of resolveActiviteStructureIds(
      activite,
      resolveDnaStructureIds,
      structureIdsInScope
    )) {
      const latest = latestByStructureId.get(structureId);
      if (!latest) {
        latestByStructureId.set(structureId, {
          monthKey,
          activiteByDnaCode: new Map([[activite.dnaCode, activite]]),
        });
      } else if (
        latest.monthKey === monthKey &&
        !latest.activiteByDnaCode.has(activite.dnaCode)
      ) {
        latest.activiteByDnaCode.set(activite.dnaCode, activite);
      }
    }
  }

  return latestByStructureId;
};

const accumulateActiviteSummaryTotals = (
  context: StatistiquesActiviteSummaryContext,
  structureTypeById: Map<number, StatistiqueDbStructure["type"]>
): ActiviteTotals => {
  const { activites, resolveDnaStructureIds, structures } = context;
  const structureIdsNow = new Set(structures.map((structure) => structure.id));

  const summaryTotals = emptyActiviteTotals();
  const latestActivitesByStructureId = buildLatestActivitesByStructureId(
    activites,
    resolveDnaStructureIds,
    structureIdsNow
  );

  for (const [structureId, latest] of latestActivitesByStructureId) {
    for (const activite of latest.activiteByDnaCode.values()) {
      accumulateActivite(
        summaryTotals,
        activite,
        [structureId],
        structureTypeById
      );
    }
  }

  return summaryTotals;
};

const buildStructureTypeById = (
  allStructures: StatistiqueDbStructure[]
): Map<number, StatistiqueDbStructure["type"]> =>
  new Map(allStructures.map((structure) => [structure.id, structure.type]));

const computeActiviteByMonthTotals = (
  context: StatistiquesActiviteByMonthContext,
  structureTypeById: Map<number, StatistiqueDbStructure["type"]>
): Map<string, ActiviteTotals> => {
  const { activites, resolveDnaStructureIds, activeStructureIdsByPeriod } =
    context;
  const byMonth = new Map<string, ActiviteTotals>();

  for (const activite of activites) {
    const monthKey = toMonthKey(new Date(activite.date));
    const activeStructureIdsForMonth = lookupActiveStructureIds(
      activeStructureIdsByPeriod,
      "month",
      monthKey
    );
    const structureIds = resolveActiviteStructureIds(
      activite,
      resolveDnaStructureIds,
      activeStructureIdsForMonth
    );
    if (structureIds.length === 0) {
      continue;
    }

    const monthTotals = byMonth.get(monthKey) ?? emptyActiviteTotals();
    accumulateActivite(monthTotals, activite, structureIds, structureTypeById);
    byMonth.set(monthKey, monthTotals);
  }

  return byMonth;
};

const toActiviteByMonthStats = (
  byMonth: Map<string, ActiviteTotals>
): ActiviteByMonthStat[] =>
  [...byMonth.entries()]
    .sort(([monthKeyA], [monthKeyB]) => monthKeyA.localeCompare(monthKeyB))
    .map(([monthKey, monthTotals]) =>
      toActiviteByMonthStat(monthKey, monthTotals)
    );

export const computeActiviteByMonth = (
  context: StatistiquesActiviteByMonthContext
): ActiviteByMonthStat[] =>
  toActiviteByMonthStats(
    computeActiviteByMonthTotals(
      context,
      buildStructureTypeById(context.allStructures)
    )
  );

export type ActiviteYearField =
  | "placesEnregistreesDna"
  | "placesOccupees"
  | "placesIndisponibles"
  | "presencesInduesTotal";

export const computeActiviteFieldForYears = (
  context: StatistiquesActiviteByMonthContext,
  years: number[],
  aggregation: NumericAggregation,
  field: ActiviteYearField
): (number | null)[] => {
  const valuesByYear = new Map<number, number[]>();
  for (const month of computeActiviteByMonth(context)) {
    const year = month.date.getUTCFullYear();
    const values = valuesByYear.get(year) ?? [];
    values.push(month[field]);
    valuesByYear.set(year, values);
  }

  return years.map((year) =>
    roundStatsNumber(aggregateValues(valuesByYear.get(year) ?? [], aggregation))
  );
};

export const computeActiviteStatistiques = (
  context: StatistiquesContext
): StatistiqueApiRead["activite"] => {
  const structureTypeById = buildStructureTypeById(context.allStructures);

  return {
    summary: toActiviteSummary(
      accumulateActiviteSummaryTotals(context, structureTypeById)
    ),
    byMonth: toActiviteByMonthStats(
      computeActiviteByMonthTotals(context, structureTypeById)
    ),
  };
};
