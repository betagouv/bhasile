import { formatMonthLabel, toMonthKey } from "@/app/utils/date.util";
import { formatPlural, pluralize } from "@/app/utils/string.util";
import { ImportError } from "@/types/import.type";
import {
  findDepartementNumero,
  normalizeDepartementName,
} from "@/utils-server/departement-name.server.util";
import { parseNumericCell } from "@/utils-server/xlsx.server.util";

import {
  RMU_CATEGORIE_LABELS,
  type RmuBlock,
  type RmuCategorieKey,
} from "./rmu-xlsx.util";

export const validateRmuBlocks = (
  blocks: RmuBlock[],
  numeroByName: Map<string, string>
): RmuValidation => {
  const validation: RmuValidation = {
    rmus: [],
    departements: [],
    ignoredTotals: [],
    errors: [],
  };
  const seenNumeros = new Set<string>();

  for (const block of blocks) {
    if (block.isRegionTotal) {
      validation.ignoredTotals.push(block.name);
      continue;
    }

    const issues: string[] = [];
    const departementNumero = findDepartementNumero(numeroByName, block.name);
    if (!departementNumero) {
      issues.push(
        `département « ${normalizeDepartementName(block.name)} » inconnu`
      );
    } else if (seenNumeros.has(departementNumero)) {
      issues.push("département présent plusieurs fois dans le fichier");
    }

    const valuesByMonth = new Map<
      string,
      Omit<RmuRecord, "departementNumero">
    >();
    for (const { categorie, date, value } of block.cells) {
      const count = parseCount(value);
      if (count === null) {
        issues.push(
          `${RMU_CATEGORIE_LABELS[categorie]} en ${formatMonthLabel(date)} : « ${value} » n’est pas un entier positif ou nul`
        );
        continue;
      }
      const monthKey = toMonthKey(date);
      const values = valuesByMonth.get(monthKey) ?? { date, ...EMPTY_VALUES };
      values[categorie] = count;
      valuesByMonth.set(monthKey, values);
    }

    if (issues.length > 0 || !departementNumero) {
      validation.errors.push({ key: block.name, issues });
      continue;
    }

    seenNumeros.add(departementNumero);
    validation.departements.push(normalizeDepartementName(block.name));
    validation.rmus.push(
      ...[...valuesByMonth.values()].map((values) => ({
        departementNumero,
        ...values,
      }))
    );
  }

  return validation;
};

export const describeRmuChanges = ({
  rmus,
  departements,
  ignoredTotals,
  existingRmus,
}: RmuChanges): string[] => {
  const existingKeys = new Set(existingRmus.map(toRmuKey));
  const updated = rmus.filter((rmu) => existingKeys.has(toRmuKey(rmu))).length;
  const created = rmus.length - updated;

  return [
    `Mois couverts : ${formatRmuPeriod(getRmuPeriod(rmus))}`,
    `Départements : ${departements.join(", ")}`,
    `${formatPlural(created, "relevé")} ${pluralize(created, "mensuel")} ${pluralize(created, "créé")}`,
    `${formatPlural(updated, "relevé")} ${pluralize(updated, "mensuel")} mis à jour`,
    ...(ignoredTotals.length > 0
      ? [
          `${formatPlural(ignoredTotals.length, "bloc")} « Total Région » ${pluralize(ignoredTotals.length, "ignoré")} : ${ignoredTotals.join(", ")}`,
        ]
      : []),
  ];
};

export const getRmuPeriod = (rmus: Pick<RmuRecord, "date">[]): RmuPeriod => {
  const dates = rmus
    .map(({ date }) => date)
    .sort((a, b) => a.getTime() - b.getTime());
  return { first: dates[0], last: dates[dates.length - 1] };
};

export const formatRmuPeriod = ({ first, last }: RmuPeriod): string =>
  toMonthKey(first) === toMonthKey(last)
    ? formatMonthLabel(first)
    : `de ${formatMonthLabel(first)} à ${formatMonthLabel(last)}`;

const EMPTY_VALUES: Record<RmuCategorieKey, null> = {
  deboutesSansMesureAdministrative: null,
  misesEnDemeure: null,
  referesEngages: null,
  referesExecutes: null,
};

const parseCount = (value: unknown): number | null => {
  const count = parseNumericCell(value);
  return count !== null && Number.isInteger(count) && count >= 0 ? count : null;
};

const toRmuKey = ({
  departementNumero,
  date,
}: Pick<RmuRecord, "departementNumero" | "date">): string =>
  `${departementNumero}|${toMonthKey(date)}`;

export type RmuRecord = {
  departementNumero: string;
  date: Date;
} & Record<RmuCategorieKey, number | null>;

type RmuPeriod = { first: Date; last: Date };

type RmuValidation = {
  rmus: RmuRecord[];
  departements: string[];
  ignoredTotals: string[];
  errors: ImportError[];
};

type RmuChanges = Omit<RmuValidation, "errors"> & {
  existingRmus: Pick<RmuRecord, "departementNumero" | "date">[];
};
