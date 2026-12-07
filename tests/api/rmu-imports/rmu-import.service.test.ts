import {
  createRmuBlock,
  createRmuCell,
  FEVRIER_2025,
  RMU_DEPARTEMENTS,
} from "tests/test-utils/factories/rmu.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  applyRmuImport,
  previewRmuImport,
} from "@/app/api/rmu-imports/rmu-import.service";

const mockLoadRmuFile = vi.fn();
const mockSaveRmuImport = vi.fn();
const mockArchiveImportFile = vi.fn();

vi.mock("@/app/api/rmu-imports/rmu-xlsx.util", async (importOriginal) => ({
  ...(await importOriginal()),
  loadRmuFile: (...args: unknown[]) => mockLoadRmuFile(...args),
}));

vi.mock("@/utils-server/import-archive.server.util", () => ({
  archiveImportFile: (...args: unknown[]) => mockArchiveImportFile(...args),
}));

vi.mock("@/app/api/departements/departement.repository", () => ({
  findDepartements: async () => RMU_DEPARTEMENTS,
}));

vi.mock("@/app/api/rmu-imports/rmu-import.repository", () => ({
  findRmus: async () => [],
  saveRmuImport: (...args: unknown[]) => mockSaveRmuImport(...args),
}));

const file = {
  buffer: Buffer.from(""),
  fileName: "Suivi RMU HDF.xlsx",
  month: null,
};

const validBlocks = [
  createRmuBlock({
    cells: [createRmuCell(), createRmuCell({ date: FEVRIER_2025 })],
  }),
  createRmuBlock({ name: "Hauts-de-France", isRegionTotal: true }),
];

describe("rmu-import.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoadRmuFile.mockReturnValue(validBlocks);
  });

  it("simule les changements d'un fichier valide sans rien écrire", async () => {
    expect(await previewRmuImport(file)).toEqual({
      summary: "1 département dans le fichier",
      changes: [
        "Mois couverts : de janvier 2025 à février 2025",
        "Départements : Aisne",
        "2 relevés mensuels créés",
        "0 relevé mensuel mis à jour",
        "1 bloc « Total Région » ignoré : Hauts-de-France",
      ],
      errors: [],
    });
    expect(mockSaveRmuImport).not.toHaveBeenCalled();
  });

  it("liste les erreurs sans simuler de changement", async () => {
    mockLoadRmuFile.mockReturnValue([createRmuBlock({ name: "Atlantide" })]);

    const preview = await previewRmuImport(file);

    expect(preview.changes).toEqual([]);
    expect(preview.errors).toEqual([
      { key: "Atlantide", issues: ["département « Atlantide » inconnu"] },
    ]);
  });

  it("refuse d'importer un fichier qui contient des erreurs", async () => {
    mockLoadRmuFile.mockReturnValue([
      createRmuBlock({ cells: [createRmuCell({ value: "NC" })] }),
    ]);

    await expect(applyRmuImport(file)).rejects.toMatchObject({ status: 400 });
    expect(mockArchiveImportFile).not.toHaveBeenCalled();
    expect(mockSaveRmuImport).not.toHaveBeenCalled();
  });

  it("refuse un fichier sans aucune donnée de département", async () => {
    mockLoadRmuFile.mockReturnValue([
      createRmuBlock({ name: "Hauts-de-France", isRegionTotal: true }),
    ]);

    await expect(applyRmuImport(file)).rejects.toMatchObject({ status: 400 });
    expect(mockSaveRmuImport).not.toHaveBeenCalled();
  });

  it("archive le fichier sous l'année du dernier mois puis écrit les relevés", async () => {
    expect(await applyRmuImport(file)).toEqual({
      summary:
        "2 relevés mensuels importés pour 1 département, de janvier 2025 à février 2025.",
    });
    expect(mockArchiveImportFile).toHaveBeenCalledWith(file, "rmu/2025");
    expect(mockSaveRmuImport).toHaveBeenCalledWith([
      expect.objectContaining({ departementNumero: "02", referesEngages: 3 }),
      expect.objectContaining({ departementNumero: "02", date: FEVRIER_2025 }),
    ]);
  });
});
