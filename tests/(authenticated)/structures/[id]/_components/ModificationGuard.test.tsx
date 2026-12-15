import { screen, waitFor } from "@testing-library/react";
import { SessionProvider } from "next-auth/react";
import {
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { createStructure } from "tests/test-utils/structure.factory";
import { renderWithStructurePageProviders } from "tests/test-utils/structure-page-test.helpers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ModificationGuard } from "@/app/(authenticated)/(with-menu)/structures/[id]/_components/ModificationGuard";
import { AppAbilityProvider } from "@/contexts/AbilityProvider";
import { StructureForm } from "@/lib/casl";

const mockReplace = vi.fn();
const mockUseSelectedLayoutSegment = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => "/structures/42",
  useSelectedLayoutSegment: () => mockUseSelectedLayoutSegment(),
}));

const operateurEditeur = createSessionUser({
  operateurId: 1,
  grants: [createSessionGrant({ departementNumeros: ["75"] })],
});

describe("ModificationGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["modification", "adresses"],
    ["actualisation", "01-places"],
  ] as [StructureForm, string][])(
    "ouvre à un opérateur éditeur la page %s/%s",
    (structureForm, segment) => {
      renderGuard(structureForm, segment);

      expect(screen.getByText("Contenu protégé")).toBeInTheDocument();
      expect(mockReplace).not.toHaveBeenCalled();
    }
  );

  it.each([
    ["modification", "notes"],
    ["modification", "finances"],
    ["modification", "documents-financiers"],
    ["actualisation", "02-documents-financiers"],
    ["actualisation", "03-analyse-financiere"],
    ["finalisation", "02-documents-financiers"],
  ] as [StructureForm, string][])(
    "renvoie un opérateur éditeur vers la fiche depuis la page %s/%s",
    async (structureForm, segment) => {
      renderGuard(structureForm, segment);

      expect(screen.queryByText("Contenu protégé")).not.toBeInTheDocument();
      await waitFor(() =>
        expect(mockReplace).toHaveBeenCalledWith("/structures/42")
      );
    }
  );
});

const renderGuard = (structureForm: StructureForm, segment: string) => {
  mockUseSelectedLayoutSegment.mockReturnValue(segment);
  renderWithStructurePageProviders(
    createStructure({ id: 42 }),
    <SessionProvider
      session={{ user: operateurEditeur, expires: "2999-12-31T00:00:00.000Z" }}
    >
      <AppAbilityProvider>
        <ModificationGuard structureForm={structureForm}>
          <p>Contenu protégé</p>
        </ModificationGuard>
      </AppAbilityProvider>
    </SessionProvider>
  );
};
