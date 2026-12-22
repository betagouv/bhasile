import { fireEvent, screen } from "@testing-library/react";
import { mockStructurePageFetch } from "tests/test-utils/http.mock";
import { createFinalisationFinanceValidStructure } from "tests/test-utils/structure.factory";
import {
  clickButtonByName,
  expectFinalisationStepValidation,
  FinalisationStepValidationPayload,
  findPutStructuresCall,
  flushAutoSaveDebounce,
  getLatestPutStructuresPayloadMatching,
  getPutStructuresPayload,
  renderWithStructurePageProviders,
} from "tests/test-utils/structure-page-test.helpers";
import { mockRouterPush } from "tests/test-utils/structure-page-test.mocks";
import { beforeEach, describe, expect, it, vi } from "vitest";

import FinalisationFinancePage from "@/app/(authenticated)/(with-menu)/structures/[id]/finalisation/03-finance/page";
import { getCurrentYear } from "@/app/utils/now.util";
import { StructureApiRead } from "@/schemas/api/structure.schema";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockRouterPush, refresh: vi.fn() }),
  usePathname: () => "/",
}));

describe("FinalisationFinance page integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    global.fetch = vi.fn();
  });

  it("valide l'étape finance et envoie l'étape de finalisation à jour dans le payload PUT", async () => {
    // GIVEN
    const structure = createFinalisationFinanceValidStructure(77);
    const mockedFetch = mockStructurePageFetch(structure);

    renderWithStructurePageProviders(structure, <FinalisationFinancePage />);
    // WHEN
    await clickButtonByName("Je valide la saisie de cette page");

    // THEN
    const putCall = findPutStructuresCall(mockedFetch);
    expect(putCall).toBeDefined();

    const body =
      getLatestPutStructuresPayloadMatching<FinalisationStepValidationPayload>(
        mockedFetch,
        (payload) =>
          payload.forms?.[0]?.formSteps?.some(
            (step) => step.stepDefinition.label === "03-finance"
          ) ?? false
      );
    expectFinalisationStepValidation(body, {
      structureId: 77,
      stepLabel: "03-finance",
      nextRoute: "04-controles",
      mockRouterPush,
    });
  });

  it("bloque la validation quand les indicateurs financiers d'une année hors CPOM sont manquants", async () => {
    // GIVEN
    const validStructure = createFinalisationFinanceValidStructure(78);
    const structure = {
      ...validStructure,
      isInCpomPerYear: {
        ...validStructure.isInCpomPerYear,
        [getCurrentYear()]: false,
      },
      indicateursFinanciers: [],
    };
    const mockedFetch = mockStructurePageFetch(structure);

    renderWithStructurePageProviders(structure, <FinalisationFinancePage />);
    // WHEN
    await clickButtonByName("Je valide la saisie de cette page");

    // THEN
    expect(
      screen.getByText(
        new RegExp(`réalisé ou prévisionnel ${getCurrentYear()}.*requis`, "i")
      )
    ).toBeInTheDocument();
    expect(findPutStructuresCall(mockedFetch)).toBeUndefined();
    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it("valide l'étape finance même si la convention du CPOM n'a pas de document", async () => {
    // GIVEN
    const structure = createStructureWithIncompleteCpom(80);
    const mockedFetch = mockStructurePageFetch(structure);

    renderWithStructurePageProviders(structure, <FinalisationFinancePage />);
    // WHEN
    await clickButtonByName("Je valide la saisie de cette page");

    // THEN
    expect(findPutStructuresCall(mockedFetch)).toBeDefined();
    expect(mockRouterPush).toHaveBeenCalledWith("04-controles");
  });

  it("sauvegarde automatiquement même si la convention du CPOM n'a pas de document", async () => {
    // GIVEN
    const structure = createStructureWithIncompleteCpom(81);
    const mockedFetch = mockStructurePageFetch(structure);

    vi.useFakeTimers();
    renderWithStructurePageProviders(structure, <FinalisationFinancePage />);

    // WHEN
    const input = screen.getAllByRole("textbox")[0];
    fireEvent.change(input, { target: { value: "12" } });
    await flushAutoSaveDebounce();

    // THEN
    expect(findPutStructuresCall(mockedFetch)).toBeDefined();
  });

  it("sauvegarde automatiquement les données finance après le debounce", async () => {
    // GIVEN
    const structure = createFinalisationFinanceValidStructure(79);
    const mockedFetch = mockStructurePageFetch(structure);

    vi.useFakeTimers();
    renderWithStructurePageProviders(structure, <FinalisationFinancePage />);

    // WHEN
    const input = screen.getAllByRole("textbox")[0];
    fireEvent.change(input, { target: { value: "12" } });
    await flushAutoSaveDebounce();

    // THEN
    expect(findPutStructuresCall(mockedFetch)).toBeDefined();
    const payload = getPutStructuresPayload<{
      id: number;
      budgets?: Array<{ year: number }>;
      indicateursFinanciers?: Array<{ year: number }>;
    }>(mockedFetch);
    expect(payload.id).toBe(79);
    expect(payload.budgets ?? payload.indicateursFinanciers).toBeTruthy();
    expect(mockRouterPush).not.toHaveBeenCalled();
  });
});

const createStructureWithIncompleteCpom = (id: number): StructureApiRead => ({
  ...createFinalisationFinanceValidStructure(id),
  cpomStructures: [
    {
      structureId: id,
      dateStart: "2021-01-01T00:00:00.000Z",
      dateEnd: "2027-12-31T00:00:00.000Z",
      cpom: {
        id: 1,
        name: "CPOM sans convention",
        operateur: { id: 1, name: "Opérateur" },
        operateurId: 1,
        actesAdministratifs: [
          { id: 1, category: "CONVENTION_CPOM", fileUploads: [] },
        ],
      },
    },
  ],
});
