import type { CellObject, Range, WorkSheet } from "xlsx";
import * as XLSX from "xlsx";

/* Normalise la valeur d'une cellule */
export function normalizeCellValue(val: unknown): string {
  if (val === null || val === undefined) {
    return "";
  }
  return String(val).trim();
}

/* Décode la plage utilisée d'une feuille, "A1" si la feuille est vide. */
export function decodeSheetRange(sheet: WorkSheet): Range {
  return XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
}

const getCell = (
  sheet: WorkSheet,
  row: number,
  col: number
): CellObject | undefined => sheet[XLSX.utils.encode_cell({ r: row, c: col })];

/* Valeur brute d'une cellule (row/col en indices 0-based). */
export function getCellValue(
  sheet: WorkSheet,
  row: number,
  col: number
): unknown {
  return getCell(sheet, row, col)?.v;
}

/* Nombre d'une cellule numérique, sinon son texte affiché (« #DIV/0! », « TRUE »…). */
export function getCellNumberOrText(
  sheet: WorkSheet,
  row: number,
  col: number
): number | string {
  const cell = getCell(sheet, row, col);
  if (!cell) {
    return "";
  }
  return cell.t === "n" ? Number(cell.v) : XLSX.utils.format_cell(cell);
}

/* Convertit une valeur de cellule en nombre, ou null si vide/non numérique. */
export function parseNumericCell(raw: unknown): number | null {
  if (
    raw === "" ||
    raw === null ||
    raw === undefined ||
    Number.isNaN(Number(raw))
  ) {
    return null;
  }
  return Number(raw);
}

/**
 * Construit une table de correspondance "libellé d'en-tête normalisé -> clé métier"
 * à partir d'un ou plusieurs libellés possibles par clé.
 */
export function buildLabelLookup<Key extends string>(
  labelsByKey: Record<Key, string | string[]>
): Map<string, Key> {
  const lookup = new Map<string, Key>();
  for (const [key, labels] of Object.entries(labelsByKey) as [
    Key,
    string | string[],
  ][]) {
    const labelList = Array.isArray(labels) ? labels : [labels];
    for (const label of labelList) {
      lookup.set(label.trim().toLowerCase(), key);
    }
  }
  return lookup;
}
