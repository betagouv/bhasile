import { screen, waitFor } from "@testing-library/react";
import {
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ModificationDescriptionPage from "@/app/(authenticated)/(with-menu)/structures/[id]/modification/description/page";
import { StructureType } from "@/types/structure.type";

import { mockStructurePageFetch } from "../../../../../test-utils/http.mock";
import { createStructure } from "../../../../../test-utils/structure.factory";
import {
  clickButtonByName,
  findPutStructuresCall,
  getPutStructuresPayload,
  renderWithStructurePageProviders,
} from "../../../../../test-utils/structure-page-test.helpers";
import { mockRouterPush } from "../../../../../test-utils/structure-page-test.mocks";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockRouterPush, refresh: vi.fn() }),
  useParams: () => ({}),
  usePathname: () => "/",
}));

describe("ModificationDescription page integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    global.fetch = vi.fn();
  });

  it("soumet la description et redirige vers la page de la structure", async () => {
    // GIVEN
    const structure = createStructure({ id: 77, type: StructureType.CADA });
    const mockedFetch = mockStructurePageFetch(structure);

    renderWithStructurePageProviders(
      structure,
      <ModificationDescriptionPage />
    );
    await waitFor(() => {
      expect(mockedFetch).toHaveBeenCalledWith(
        "/api/dna-codes?structureId=77&operateurId=1&departementAdministratif=75&type=CADA"
      );
    });

    // WHEN
    await clickButtonByName("Valider");

    // THEN
    const putCall = findPutStructuresCall(mockedFetch);
    expect(putCall).toBeDefined();

    const body = getPutStructuresPayload<{
      id: number;
      codeBhasile: string;
      nom: string;
      public: string;
      adresseAdministrative: string;
      codePostalAdministratif: string;
      communeAdministrative: string;
      departementAdministratif: string;
      contacts: unknown[];
      dnaStructures: Array<{
        id: number;
        description: string;
        dna: { code: string };
      }>;
      structureFinesses: unknown[];
      type: string;
    }>(mockedFetch);
    expect(body.id).toBe(77);
    expect(body.codeBhasile).toBe("BHA-77");
    expect(body.nom).toBe(structure.nom);
    expect(body.public).toBe("Tout public");
    expect(body.adresseAdministrative).toBe(structure.adresseAdministrative);
    expect(body.codePostalAdministratif).toBe(
      structure.codePostalAdministratif
    );
    expect(body.communeAdministrative).toBe(structure.communeAdministrative);
    expect(body.departementAdministratif).toBe(
      structure.departementAdministratif
    );
    expect(
      screen.getByRole("heading", { name: "Contacts" })
    ).toBeInTheDocument();
    expect(body.contacts).toEqual(structure.contacts);
    expect(body.dnaStructures).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dna: expect.objectContaining({
            code: "C0001",
          }),
        }),
      ])
    );
    expect(body.structureFinesses).toEqual(structure.structureFinesses);
    expect(mockRouterPush).toHaveBeenCalledWith("/structures/77");
  });

  describe("pour un opérateur éditeur", () => {
    beforeEach(() => {
      vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("masque les contacts et ne les envoie pas", async () => {
      // GIVEN
      const structure = createStructure({ id: 77, type: StructureType.CADA });
      const mockedFetch = mockStructurePageFetch(structure);
      const operateurEditeur = createSessionUser({
        operateurId: 1,
        grants: [createSessionGrant({ departementNumeros: ["75"] })],
      });

      renderWithStructurePageProviders(
        structure,
        <ModificationDescriptionPage />,
        operateurEditeur
      );
      await waitFor(() => {
        expect(mockedFetch).toHaveBeenCalledWith(
          "/api/dna-codes?structureId=77&operateurId=1&departementAdministratif=75&type=CADA"
        );
      });

      // WHEN
      await clickButtonByName("Valider");

      // THEN
      expect(
        screen.queryByRole("heading", { name: "Contacts" })
      ).not.toBeInTheDocument();
      const body = getPutStructuresPayload<{ contacts?: unknown[] }>(
        mockedFetch
      );
      expect(body).not.toHaveProperty("contacts");
      expect(mockRouterPush).toHaveBeenCalledWith("/structures/77");
    });
  });
});
