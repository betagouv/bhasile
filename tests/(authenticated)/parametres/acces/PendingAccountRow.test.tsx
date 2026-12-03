import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  expectJsonRequest,
  installMockFetch,
  mockFetch,
  toJsonResponse,
} from "tests/test-utils/http.mock";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PendingAccountRow } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/PendingAccountRow";
import { FetchStateProvider } from "@/contexts/FetchStateContext";
import { PendingAccountApiRead } from "@/types/pending-account.type";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: mockRefresh }),
  usePathname: () => "/parametres/acces/en-attente",
}));

const account: PendingAccountApiRead = {
  id: 30,
  email: "jules+test@adoma.fr",
  name: "Jules Contact",
  status: "PENDING",
  request: null,
  contactStructures: [],
  lastConnection: "2026-11-20T10:00:00.000Z",
};

const contactStructures = ["PAR-0123 – CADA Paris", "PAR-0456"];

const renderRow = (overrides: Partial<PendingAccountApiRead> = {}) =>
  render(
    <FetchStateProvider>
      <table>
        <tbody>
          <PendingAccountRow account={{ ...account, ...overrides }} />
        </tbody>
      </table>
    </FetchStateProvider>
  );

const refuseButton = () =>
  screen.getByTitle("Refuser l’accès de Jules Contact");

describe("PendingAccountRow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMockFetch();
    mockFetch.mockResolvedValue(toJsonResponse(200, "ok"));
  });

  it.each([
    ["un utilisateur sans accès", null, "/api/users/30"],
    ["une demande agent", "agent", "/api/agents/30"],
    ["une demande opérateur", "operateur", "/api/operateur-users/30"],
  ] as const)(
    "refuse %s sur sa route puis rafraîchit la liste",
    async (_, kind, url) => {
      const user = userEvent.setup();
      renderRow({ request: kind && { kind, targetName: "Cible demandée" } });

      await user.click(refuseButton());

      await expectJsonRequest(url, "PUT", { status: "DEACTIVATED" });
      await waitFor(() => expect(mockRefresh).toHaveBeenCalled());
    }
  );

  it("demande confirmation avant de refuser un contact, qui perd ses structures", async () => {
    const user = userEvent.setup();
    renderRow({ contactStructures });

    await user.click(refuseButton());
    expect(mockFetch).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog", { name: "Refuser l’accès" });
    expect(
      within(dialog).getByText(/PAR-0123 – CADA Paris, PAR-0456/)
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Refuser" }));

    await expectJsonRequest("/api/users/30", "PUT", { status: "DEACTIVATED" });
  });

  it("grise un utilisateur refusé, sans le proposer au refus mais toujours affectable", () => {
    renderRow({ status: "DEACTIVATED" });

    const row = screen.getByRole("row");
    expect(row).toHaveClass("bg-contrast-grey");
    expect(
      screen.queryByTitle("Refuser l’accès de Jules Contact")
    ).not.toBeInTheDocument();
    expect(
      within(row).getByRole("link", { name: "Agent" })
    ).toBeInTheDocument();
  });

  it("propose d'affecter un utilisateur sans demande comme agent ou opérateur, email prérempli", () => {
    renderRow();

    const row = screen.getByRole("row");
    expect(within(row).getByRole("link", { name: "Agent" })).toHaveAttribute(
      "href",
      "/parametres/acces/ajout?email=jules%2Btest%40adoma.fr"
    );
    expect(
      within(row).getByRole("link", { name: "Opérateur" })
    ).toHaveAttribute(
      "href",
      "/parametres/acces/operateurs/ajout?email=jules%2Btest%40adoma.fr"
    );
  });

  it.each([
    [
      "un contact de structure",
      { contactStructures },
      "Contact de structure",
      "PAR-0123 – CADA Paris, PAR-0456",
    ],
    [
      "une demande agent",
      { request: { kind: "agent", targetName: "DDETS Finistère" } },
      "Demande agent",
      "DDETS Finistère",
    ],
    [
      "une demande opérateur",
      { request: { kind: "operateur", targetName: "Adoma" } },
      "Demande opérateur",
      "Adoma",
    ],
  ] as const)(
    "profile %s, avec son détail au survol",
    (_, overrides, label, detail) => {
      renderRow(overrides);

      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByText(detail)).toBeInTheDocument();
    }
  );

  it.each([
    ["agent", "/parametres/acces/30?from=en-attente"],
    ["operateur", "/parametres/acces/operateurs/30?from=en-attente"],
  ] as const)(
    "propose d'examiner une demande %s sur sa fiche, avec retour vers « En attente »",
    (kind, href) => {
      renderRow({ request: { kind, targetName: "Cible demandée" } });

      const row = screen.getByRole("row");
      expect(
        within(row).getByRole("link", { name: "Examiner" })
      ).toHaveAttribute("href", href);
      expect(
        within(row).queryByRole("link", { name: "Agent" })
      ).not.toBeInTheDocument();
    }
  );
});
