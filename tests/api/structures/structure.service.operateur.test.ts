import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateStructureByOperateur } from "@/app/api/structures/structure.service";

const mockUpdateOne = vi.fn();
const mockIsStructureFinalised = vi.fn();

vi.mock("@/app/api/structures/structure.repository", () => ({
  findValidatedActualisationForm: vi.fn().mockResolvedValue(null),
  findStructuresFinalisationState: vi.fn().mockResolvedValue([{ id: 1 }]),
  updateOne: (...args: unknown[]) => mockUpdateOne(...args),
}));

vi.mock("@/app/api/operateurs/operateur.repository", () => ({
  findOperateurFiliales: vi.fn(async () => []),
}));

vi.mock("@/app/api/anomalies/anomalie.service", () => ({
  recomputeAnomaliesSafely: vi.fn(),
}));

vi.mock("@/app/api/adresses/ban.service", () => ({
  locateAdresses: async (structure: unknown) => structure,
}));

vi.mock("@/app/api/structures/structure.util", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/app/api/structures/structure.util")
  >()),
  getAdresseAdministrativeCoordinates: vi.fn().mockResolvedValue({}),
  isStructureFinalised: (...args: unknown[]) =>
    mockIsStructureFinalised(...args),
}));

const scope = { id: 1, departementAdministratif: "29", operateurId: 7 };

describe("updateStructureByOperateur", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateOne.mockResolvedValue({ id: 1 });
    mockIsStructureFinalised.mockReturnValue(true);
  });

  it("rejette la modification d'une structure non finalisée", async () => {
    // GIVEN
    mockIsStructureFinalised.mockReturnValue(false);

    // WHEN
    const update = updateStructureByOperateur(
      { id: 1, adresseAdministrative: "2 rue neuve" },
      scope
    );

    // THEN
    await expect(update).rejects.toMatchObject({ status: 404 });
    expect(mockUpdateOne).not.toHaveBeenCalled();
  });

  it("enregistre une adresse administrative restée dans le même département", async () => {
    // WHEN
    await updateStructureByOperateur(
      {
        id: 1,
        adresseAdministrative: "2 rue neuve",
        departementAdministratif: "29",
      },
      scope
    );

    // THEN
    expect(mockUpdateOne).toHaveBeenCalledOnce();
  });

  it("rejette un changement de département administratif", async () => {
    // WHEN
    const update = updateStructureByOperateur(
      { id: 1, departementAdministratif: "56" },
      scope
    );

    // THEN
    await expect(update).rejects.toMatchObject({ status: 400 });
    expect(mockUpdateOne).not.toHaveBeenCalled();
  });
});
