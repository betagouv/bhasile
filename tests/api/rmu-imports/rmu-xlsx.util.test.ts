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

const buildHeader = (label = ""): unknown[] => [
  "",
  label,
  JANVIER_2025_SERIAL,
  FEVRIER_2025_SERIAL,
  "Cumul 2025",
  "Commentaires",
];

const buildWorkbook = (rows: unknown[][]): Buffer => {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(rows),
    "Suivi"
  );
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
      isRegionTotal: false,
      cells: [
        {
          categorie: "deboutesSansMesureAdministrative",
          date: JANVIER_2025,
          value: 18,
        },
        { categorie: "referesEngages", date: FEVRIER_2025, value: 0 },
      ],
    });
  });

  it("marque le bloc qui suit un en-tête « Total Région »", () => {
    const blocks = loadRmuFile(buildWorkbook(SUIVI_RMU));

    expect(
      blocks.map(({ name, isRegionTotal }) => [name, isRegionTotal])
    ).toEqual([
      ["Aisne", false],
      ["Hauts-de-France", true],
    ]);
  });

  it("refuse un en-tête de mois qui n'est pas une date", () => {
    const rows = [["", "", "janvier", "Cumul 2025", "Commentaires"]];

    expect(() => loadRmuFile(buildWorkbook(rows))).toThrow(
      /En-tête de mois invalide/
    );
  });

  it("refuse un fichier sans bloc de département", () => {
    expect(() => loadRmuFile(buildWorkbook([["Code", "Capacité"]]))).toThrow(
      /Aucun bloc de département/
    );
  });
});
