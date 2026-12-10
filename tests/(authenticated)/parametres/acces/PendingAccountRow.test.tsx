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

const deactivateTitle = "Désactiver le compte de Jules Contact";

describe("PendingAccountRow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMockFetch();
    mockFetch.mockResolvedValue(toJsonResponse(200, "ok"));
  });

  it("désactive un utilisateur sans accès puis rafraîchit la liste", async () => {
    const user = userEvent.setup();
    renderRow();

    await user.click(screen.getByTitle(deactivateTitle));

    await expectJsonRequest("/api/users/30", "PUT", { status: "DEACTIVATED" });
    await waitFor(() => expect(mockRefresh).toHaveBeenCalled());
  });

  it("ne propose plus de désactiver un utilisateur désactivé, toujours affectable", () => {
    renderRow({ status: "DEACTIVATED" });

    expect(screen.queryByTitle(deactivateTitle)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agent" })).toBeInTheDocument();
  });

  it("propose d'affecter un utilisateur sans accès comme agent ou opérateur, email prérempli", () => {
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
});
