import {
  FEVRIER_2025,
  JANVIER_2025,
} from "tests/test-utils/factories/rmu.factory";
import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";

import {
  loadRmuFile,
  RMU_CATEGORIE_LABELS,
} from "@/app/api/rmu-imports/rmu-xlsx.util";

const JANVIER_2025_SERIAL = 45658;
const FEVRIER_2025_SERIAL = 45689;

const buildHeader = (
  label = "",
  months: number[] = [JANVIER_2025_SERIAL, FEVRIER_2025_SERIAL]
): unknown[] => ["", label, ...months, "Cumul 2025", "Commentaires"];

const buildWorkbook = (
  rows: unknown[][],
  cells: Record<string, XLSX.CellObject> = {}
): Buffer => {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  Object.assign(sheet, cells);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Suivi");
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
};

const SUIVI_RMU = [
  ["Région : Hauts-de-France"],
  buildHeader(),
  ["Aisne", RMU_CATEGORIE_LABELS.deboutesSansMesureAdministrative, 18, "", 18],
  ["", RMU_CATEGORIE_LABELS.referesEngages, "", 0, 0, "à relancer"],
  buildHeader("Total Région"),
  ["Hauts-de-France", RMU_CATEGORIE_LABELS.referesEngages, 13, 5, 18],
];

describe("loadRmuFile", () => {
  it("lit chaque bloc avec ses cases renseignées, datées au dernier jour du mois", () => {
    const [aisne] = loadRmuFile(buildWorkbook(SUIVI_RMU));

    expect(aisne).toEqual({
      name: "Aisne",
      cells: [
        {
          categorie: "deboutesSansMesureAdministrative",
          date: JANVIER_2025,
          value: 18,
        },
        { categorie: "referesEngages", date: FEVRIER_2025, value: 0 },
      ],
      unknownLabels: [],
    });
  });

  it("écarte le bloc qui suit un en-tête « Total Région »", () => {
    const blocks = loadRmuFile(buildWorkbook(SUIVI_RMU));

    expect(blocks.map(({ name }) => name)).toEqual(["Aisne"]);
  });

  it("lit le texte affiché d'une case en erreur ou booléenne, pour qu'il soit refusé", () => {
    const rows = [
      buildHeader(),
      ["Aisne", RMU_CATEGORIE_LABELS.referesEngages, 1, true],
    ];

    const [aisne] = loadRmuFile(buildWorkbook(rows, { C2: { t: "e", v: 7 } }));

    expect(aisne.cells.map(({ value }) => value)).toEqual(["#DIV/0!", "TRUE"]);
  });

  it("relève sur son bloc une ligne au libellé inconnu", () => {
    const rows = [
      buildHeader(),
      ["Aisne", "Nombre de référés mesures utiles exécuté", 1],
    ];

    const [aisne] = loadRmuFile(buildWorkbook(rows));

    expect(aisne.unknownLabels).toEqual([
      "Nombre de référés mesures utiles exécuté",
    ]);
  });

  it("refuse une ligne placée avant le nom de son département", () => {
    const rows = [
      buildHeader(),
      ["", RMU_CATEGORIE_LABELS.deboutesSansMesureAdministrative, 4],
      ["Aisne", RMU_CATEGORIE_LABELS.referesEngages, 1],
    ];

    expect(() => loadRmuFile(buildWorkbook(rows))).toThrow(
      /Ligne 2 : .* n’est rattachée à aucun département/
    );
  });

  it("range dans le bon mois les dates d'en-tête décalées par le fuseau du serveur", () => {
    const rows = [
      buildHeader("", [45657.79, 45689.54]),
      ["Aisne", RMU_CATEGORIE_LABELS.referesEngages, 1, 2],
    ];

    const [aisne] = loadRmuFile(buildWorkbook(rows));

    expect(aisne.cells.map(({ date }) => date)).toEqual([
      JANVIER_2025,
      FEVRIER_2025,
    ]);
  });

  it("refuse un en-tête où un mois figure dans deux colonnes", () => {
    const rows = [buildHeader("", [JANVIER_2025_SERIAL, 45688])];

    expect(() => loadRmuFile(buildWorkbook(rows))).toThrow(
      "En-tête de mois invalide (cellule D1) : janvier 2025 figure déjà dans une autre colonne"
    );
  });

  it("refuse un en-tête de mois qui n'est pas une date", () => {
    const rows = [["", "", "janvier", "Cumul 2025", "Commentaires"]];

    expect(() => loadRmuFile(buildWorkbook(rows))).toThrow(
      "En-tête de mois invalide (cellule C1) : « janvier » n’est pas une date"
    );
  });

  it("refuse un fichier sans bloc de département", () => {
    expect(() => loadRmuFile(buildWorkbook([["Code", "Capacité"]]))).toThrow(
      /Aucun bloc de département/
    );
  });
});
