import type { Range, WorkSheet } from "xlsx";
import * as XLSX from "xlsx";

import { endOfMonthUtcFromDate } from "@/app/utils/date.util";
import { DomainError } from "@/app/utils/domain-error.util";
import {
  buildLabelLookup,
  decodeSheetRange,
  getCellValue,
  normalizeCellValue,
} from "@/utils-server/xlsx.server.util";

export const RMU_CATEGORIE_LABELS: Record<RmuCategorieKey, string> = {
  deboutesSansMesureAdministrative:
    "Nombre de déboutés sortis du DNA sans mesure administrative",
  misesEnDemeure: "Nombre de mises en demeure du préfet de quitter les lieux",
  referesEngages: "Nombre de référés mesures utiles engagés",
  referesExecutes: "Nombre de référés mesures utiles exécutés",
};

const categorieKeyByLabel = buildLabelLookup(RMU_CATEGORIE_LABELS);

const COMMENTAIRES_HEADER = "commentaires";
const CUMUL_HEADER_PREFIX = "cumul";
const TOTAL_HEADER_PREFIX = "total";
const DEPARTEMENT_COL_OFFSET = 0;
const CATEGORIE_COL_OFFSET = 1;
const FIRST_MONTH_COL_OFFSET = 2;

const EXCEL_EPOCH_UTC_MS = Date.UTC(1899, 11, 30);
const DAY_MS = 86400 * 1000;

/* Un fichier "Suivi RMU" ne contient qu'un seul onglet, pour une seule région. */
export function loadRmuFile(buffer: Buffer): RmuBlock[] {
  const wb = XLSX.read(buffer, { type: "buffer", raw: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new DomainError("Le fichier ne contient aucun onglet");
  }
  const blocks = parseSheet(wb.Sheets[sheetName]);
  if (blocks.length === 0) {
    throw new DomainError(
      "Aucun bloc de département trouvé : les en-têtes de mois, « Cumul » et « Commentaires » sont absents"
    );
  }
  return blocks;
}

function parseSheet(sheet: WorkSheet): RmuBlock[] {
  const range = decodeSheetRange(sheet);
  const departementCol = range.s.c + DEPARTEMENT_COL_OFFSET;
  const categorieCol = range.s.c + CATEGORIE_COL_OFFSET;
  const blocks: RmuBlock[] = [];
  let header: HeaderInfo | null = null;
  let block: RmuBlock | null = null;

  for (let row = range.s.r; row <= range.e.r; row++) {
    const nextHeader = readHeaderInfo(sheet, row, range);
    if (nextHeader) {
      header = nextHeader;
      block = null;
      continue;
    }
    if (!header) {
      continue;
    }

    const blockName = normalizeCellValue(
      getCellValue(sheet, row, departementCol)
    );
    if (blockName) {
      block = {
        name: blockName,
        isRegionTotal: header.isRegionTotal,
        cells: [],
      };
      blocks.push(block);
    }

    const categorie = categorieKeyByLabel.get(
      normalizeCellValue(getCellValue(sheet, row, categorieCol)).toLowerCase()
    );
    if (!categorie || !block) {
      continue;
    }

    for (const { col, date } of header.monthColumns) {
      const value = getCellValue(sheet, row, col);
      if (normalizeCellValue(value)) {
        block.cells.push({ categorie, date, value });
      }
    }
  }

  return blocks;
}

function readHeaderInfo(
  sheet: WorkSheet,
  row: number,
  range: Range
): HeaderInfo | null {
  const firstMonthCol = range.s.c + FIRST_MONTH_COL_OFFSET;
  const valueAt = (col: number) =>
    normalizeCellValue(getCellValue(sheet, row, col)).toLowerCase();

  let hasCommentaires = false;
  let cumulCol = -1;
  for (let col = firstMonthCol; col <= range.e.c; col++) {
    const value = valueAt(col);
    if (value === COMMENTAIRES_HEADER) {
      hasCommentaires = true;
    }
    if (value.startsWith(CUMUL_HEADER_PREFIX)) {
      cumulCol = col;
    }
  }
  if (!hasCommentaires || cumulCol < 0) {
    return null;
  }

  const monthColumns: HeaderInfo["monthColumns"] = [];
  for (let col = firstMonthCol; col < cumulCol; col++) {
    const raw = getCellValue(sheet, row, col);
    if (typeof raw !== "number") {
      throw new DomainError(
        `En-tête de mois invalide (ligne ${row + 1}, colonne ${col + 1}) : « ${normalizeCellValue(raw)} » n’est pas une date`
      );
    }
    monthColumns.push({ col, date: excelSerialToMonthEnd(raw) });
  }

  let isRegionTotal = false;
  for (let col = range.s.c; col < firstMonthCol; col++) {
    isRegionTotal ||= valueAt(col).startsWith(TOTAL_HEADER_PREFIX);
  }

  return { monthColumns, isRegionTotal };
}

const excelSerialToMonthEnd = (serial: number): Date =>
  endOfMonthUtcFromDate(new Date(EXCEL_EPOCH_UTC_MS + serial * DAY_MS));

type HeaderInfo = {
  monthColumns: { col: number; date: Date }[];
  isRegionTotal: boolean;
};

export type RmuCategorieKey =
  | "deboutesSansMesureAdministrative"
  | "misesEnDemeure"
  | "referesEngages"
  | "referesExecutes";

export type RmuCell = {
  categorie: RmuCategorieKey;
  date: Date;
  value: unknown;
};

export type RmuBlock = {
  name: string;
  isRegionTotal: boolean;
  cells: RmuCell[];
};
