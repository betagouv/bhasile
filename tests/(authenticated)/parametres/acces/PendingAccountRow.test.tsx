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
  contactStructures: ["PAR-0123 – CADA Paris", "PAR-0456"],
  lastConnection: "2026-11-20T10:00:00.000Z",
};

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

describe("PendingAccountRow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMockFetch();
    mockFetch.mockResolvedValue(toJsonResponse(200, "ok"));
  });

  it("refuse un utilisateur en attente puis rafraîchit la liste", async () => {
    const user = userEvent.setup();
    renderRow();

    await user.click(screen.getByRole("button", { name: "Refuser" }));

    await expectJsonRequest("/api/users/30", "PUT", { status: "DEACTIVATED" });
    await waitFor(() => expect(mockRefresh).toHaveBeenCalled());
  });

  it("grise un utilisateur refusé, sans le proposer au refus mais toujours affectable", () => {
    renderRow({ status: "DEACTIVATED" });

    const row = screen.getByRole("row");
    expect(row).toHaveClass("bg-contrast-grey");
    expect(
      within(row).queryByRole("button", { name: "Refuser" })
    ).not.toBeInTheDocument();
    expect(
      within(row).getByRole("link", { name: "Agent" })
    ).toBeInTheDocument();
  });

  it("propose d'affecter l'utilisateur comme agent ou opérateur, email prérempli", () => {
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

  it("profile un contact de structure et donne ses structures au survol", () => {
    renderRow();

    expect(screen.getByText("Contact de structure")).toBeInTheDocument();
    expect(
      screen.getByText("PAR-0123 – CADA Paris, PAR-0456")
    ).toBeInTheDocument();
  });

  it("n'affiche aucun profil pour un utilisateur sans demande ni structure", () => {
    renderRow({ contactStructures: [] });

    expect(screen.queryByText("Contact de structure")).not.toBeInTheDocument();
  });

  it.each([
    ["agent", "Demande agent", "/parametres/acces/30"],
    ["operateur", "Demande opérateur", "/parametres/acces/operateurs/30"],
  ] as const)(
    "profile une demande %s, avec son entité au survol, à examiner sur sa fiche",
    (kind, label, href) => {
      renderRow({ request: { kind, targetName: "Cible demandée" } });

      const row = screen.getByRole("row");
      expect(within(row).getByText(label)).toBeInTheDocument();
      expect(within(row).getByText("Cible demandée")).toBeInTheDocument();
      expect(
        within(row).getByRole("link", { name: "Examiner" })
      ).toHaveAttribute("href", href);
      expect(
        within(row).queryByRole("link", { name: "Agent" })
      ).not.toBeInTheDocument();
    }
  );
});
