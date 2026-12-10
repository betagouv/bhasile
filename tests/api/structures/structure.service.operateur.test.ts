import {
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getActualisationFormSlug } from "@/app/api/forms/form.constants";
import {
  updateActualisationByOperateur,
  updateStructureByOperateur,
} from "@/app/api/structures/structure.service";
import { StepStatus } from "@/types/form.type";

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

const YEAR = 2026;
const scope = { id: 1, departementAdministratif: "29", operateurId: 7 };
const operateur = createSessionUser({
  operateurId: 7,
  grants: [createSessionGrant({ departementNumeros: ["29"] })],
});

const buildStep = (slug: string, status: StepStatus) => ({
  id: 1,
  status,
  stepDefinition: { id: 1, slug, label: slug },
});

const buildForm = (slug: string) => ({
  id: 1,
  status: true,
  formDefinition: { id: 1, slug, name: slug, version: 1 },
  formSteps: [
    buildStep("01-places", StepStatus.VALIDE),
    buildStep("02-documents-financiers", StepStatus.VALIDE),
    buildStep("03-analyse-financiere", StepStatus.VALIDE),
    buildStep("04-actes-administratifs", StepStatus.VALIDE),
  ],
});

describe("updateActualisationByOperateur", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
    mockUpdateOne.mockResolvedValue({ id: 1 });
    mockIsStructureFinalised.mockReturnValue(true);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("ne garde que les étapes ouvertes à l'opérateur et ne valide jamais l'actualisation", async () => {
    // WHEN
    await updateActualisationByOperateur(
      {
        id: 1,
        forms: [
          buildForm(getActualisationFormSlug(YEAR)),
          buildForm("finalisation"),
        ],
      },
      YEAR,
      operateur,
      scope
    );

    // THEN
    const [savedStructure] = mockUpdateOne.mock.calls[0];
    expect(savedStructure.forms).toEqual([
      expect.objectContaining({
        status: false,
        formDefinition: expect.objectContaining({
          slug: getActualisationFormSlug(YEAR),
        }),
        formSteps: [
          expect.objectContaining({
            stepDefinition: expect.objectContaining({ slug: "01-places" }),
          }),
          expect.objectContaining({
            stepDefinition: expect.objectContaining({
              slug: "02-documents-financiers",
            }),
          }),
        ],
      }),
    ]);
  });

  it("rejette l'actualisation d'une structure non finalisée", async () => {
    // GIVEN
    mockIsStructureFinalised.mockReturnValue(false);

    // WHEN
    const update = updateActualisationByOperateur(
      { id: 1, forms: [buildForm(getActualisationFormSlug(YEAR))] },
      YEAR,
      operateur,
      scope
    );

    // THEN
    await expect(update).rejects.toMatchObject({ status: 404 });
    expect(mockUpdateOne).not.toHaveBeenCalled();
  });
});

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
