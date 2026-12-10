import { screen, waitFor } from "@testing-library/react";
import { createActualisationForm } from "tests/test-utils/factories/actualisation-form.factory";
import {
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { createFinalisationDocumentsFinanciersValidStructure } from "tests/test-utils/structure.factory";
import {
  clickButtonByName,
  renderWithStructurePageProviders,
} from "tests/test-utils/structure-page-test.helpers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ActualisationDocumentsFinanciers from "@/app/(authenticated)/(with-menu)/structures/[id]/actualisation/[year]/02-documents-financiers/page";
import { StructureApiRead } from "@/schemas/api/structure.schema";

const mockRouterPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockRouterPush, refresh: vi.fn() }),
  usePathname: () => "/",
  useParams: () => ({ year: "2026" }),
}));
vi.mock("@/app/components/forms/AutoSave", () => ({ AutoSave: () => null }));

const docsStructure = () => ({
  ...createFinalisationDocumentsFinanciersValidStructure(1),
  forms: [createActualisationForm(2026)],
});

const docsStructureCoveredByCpom = () => {
  const base = docsStructure();
  return {
    ...base,
    documentsFinanciers: [],
    cpomStructures: [
      {
        cpom: {
          documentsFinanciers: base.documentsFinanciers.map(
            (documentFinancier) => ({
              ...documentFinancier,
              structureType: base.type,
            })
          ),
        },
      },
    ] as unknown as StructureApiRead["cpomStructures"],
  };
};

const findActualisationPut = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.find(
    (call) =>
      call[0] === "/api/structures/1/actualisation" &&
      (call[1] as RequestInit | undefined)?.method === "PUT"
  );

const stepStatusInPayload = (put: unknown[] | undefined, slug: string) => {
  const payload = JSON.parse((put?.[1] as RequestInit).body as string);
  return payload.forms[0].formSteps.find(
    (formStep: { stepDefinition: { slug: string } }) =>
      formStep.stepDefinition.slug === slug
  )?.status;
};

describe("Page actualisation 02-documents-financiers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it("valide l'étape documents via la sous-route actualisation", async () => {
    const fetchMock = global.fetch as ReturnType<typeof vi.fn>;
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => docsStructure(),
    });

    renderWithStructurePageProviders(
      docsStructure(),
      <ActualisationDocumentsFinanciers />
    );

    await clickButtonByName("Valider");

    const put = findActualisationPut(fetchMock);
    expect(put).toBeDefined();
    expect(stepStatusInPayload(put, "02-documents-financiers")).toBe("VALIDE");
  });

  it("valide l'étape sans document propre quand le CPOM porte ceux du type de la structure", async () => {
    const fetchMock = global.fetch as ReturnType<typeof vi.fn>;
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => docsStructureCoveredByCpom(),
    });

    renderWithStructurePageProviders(
      docsStructureCoveredByCpom(),
      <ActualisationDocumentsFinanciers />
    );

    await clickButtonByName("Valider");

    const put = findActualisationPut(fetchMock);
    expect(put).toBeDefined();
    expect(stepStatusInPayload(put, "02-documents-financiers")).toBe("VALIDE");
  });

  describe("pour un opérateur éditeur", () => {
    beforeEach(() => {
      vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("explique que la DDETS complète la suite et ramène à la fiche de la structure", async () => {
      // GIVEN
      const fetchMock = global.fetch as ReturnType<typeof vi.fn>;
      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => docsStructure(),
      });
      const operateurEditeur = createSessionUser({
        operateurId: 1,
        grants: [createSessionGrant({ departementNumeros: ["75"] })],
      });

      renderWithStructurePageProviders(
        docsStructure(),
        <ActualisationDocumentsFinanciers />,
        operateurEditeur
      );

      // WHEN
      await clickButtonByName("Enregistrer et revenir à la fiche");

      // THEN
      expect(
        screen.getByText(/complétées par votre DDETS/)
      ).toBeInTheDocument();
      await waitFor(() =>
        expect(mockRouterPush).toHaveBeenCalledWith("/structures/1")
      );
    });
  });
});
