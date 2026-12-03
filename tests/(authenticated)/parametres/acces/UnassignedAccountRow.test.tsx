import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  expectJsonRequest,
  installMockFetch,
  mockFetch,
  toJsonResponse,
} from "tests/test-utils/http.mock";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UnassignedAccountRow } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/UnassignedAccountRow";
import { FetchStateProvider } from "@/contexts/FetchStateContext";
import { UnassignedAccountApiRead } from "@/types/unassigned-account.type";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: mockRefresh }),
  usePathname: () => "/parametres/acces/en-attente",
}));

const account: UnassignedAccountApiRead = {
  id: 30,
  email: "jules+test@adoma.fr",
  name: "Jules Contact",
  status: "PENDING",
  contactStructures: ["PAR-0123 – CADA Paris", "PAR-0456"],
  lastConnection: "2026-11-20T10:00:00.000Z",
};

const renderRow = (overrides: Partial<UnassignedAccountApiRead> = {}) =>
  render(
    <FetchStateProvider>
      <table>
        <tbody>
          <UnassignedAccountRow account={{ ...account, ...overrides }} />
        </tbody>
      </table>
    </FetchStateProvider>
  );

describe("UnassignedAccountRow", () => {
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

  it("coche un contact de structure et donne ses structures au survol", () => {
    renderRow();

    expect(screen.getByText("Contact de structure")).toBeInTheDocument();
    expect(
      screen.getByText("PAR-0123 – CADA Paris, PAR-0456")
    ).toBeInTheDocument();
  });

  it("ne coche rien pour un utilisateur qui n'est pas contact", () => {
    renderRow({ contactStructures: [] });

    expect(screen.queryByText("Contact de structure")).not.toBeInTheDocument();
  });
});
