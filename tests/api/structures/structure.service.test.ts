import { beforeEach, describe, expect, it, vi } from "vitest";

import { FINALISATION_FORM_SLUG } from "@/app/api/forms/form.constants";
import { getReadableStructureIdsSample } from "@/app/api/structures/structure.service";

import {
  createSessionGrant,
  createSessionUser,
} from "../../test-utils/factories/session-user.factory";

const mockFindStructuresFinalisationState = vi.fn();

vi.mock("@/app/api/structures/structure.repository", () => ({
  findStructuresFinalisationState: (...args: unknown[]) =>
    mockFindStructuresFinalisationState(...args),
}));

vi.mock("@/app/api/operateurs/operateur.repository", () => ({}));

vi.mock("@/app/api/anomalies/anomalie.service", () => ({
  recomputeAnomaliesSafely: vi.fn(),
}));

const operateurUser = createSessionUser({
  operateurId: 3,
  isAgent: false,
  grants: [createSessionGrant({ departementNumeros: ["59"] })],
});

const createFinalisedStructure = (id: number) => ({
  id,
  forms: [{ status: true, formDefinition: { slug: FINALISATION_FORM_SLUG } }],
  structureVersions: [],
});

const createNotFinalisedStructure = (id: number) => ({
  id,
  forms: [{ status: false, formDefinition: { slug: FINALISATION_FORM_SLUG } }],
  structureVersions: [],
});

describe("getReadableStructureIdsSample", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renvoie une liste vide quand aucune structure lisible n'est finalisée", async () => {
    mockFindStructuresFinalisationState.mockResolvedValue([
      createNotFinalisedStructure(1),
    ]);

    const structureIds = await getReadableStructureIdsSample(operateurUser);

    expect(structureIds).toEqual([]);
  });

  it("ne garde que les structures finalisées", async () => {
    mockFindStructuresFinalisationState.mockResolvedValue([
      createNotFinalisedStructure(1),
      createFinalisedStructure(2),
    ]);

    const structureIds = await getReadableStructureIdsSample(operateurUser);

    expect(structureIds).toEqual([2]);
  });

  it("s'arrête à deux structures, assez pour distinguer une structure de plusieurs", async () => {
    mockFindStructuresFinalisationState.mockResolvedValue([
      createFinalisedStructure(1),
      createFinalisedStructure(2),
      createFinalisedStructure(3),
    ]);

    const structureIds = await getReadableStructureIdsSample(operateurUser);

    expect(structureIds).toEqual([1, 2]);
  });
});
