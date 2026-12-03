import { render, screen, within } from "@testing-library/react";
import {
  createAgentApiRead,
  createPerimeterApiRead,
} from "tests/test-utils/factories/agent.factory";
import { describe, expect, it, vi } from "vitest";

import { AccountsTable } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/AccountsTable";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams("page=0"),
}));

vi.mock("@/contexts/FetchStateContext", () => ({
  useFetchState: () => ({ setFetchState: vi.fn() }),
}));

describe("AccountsTable", () => {
  it("affiche le rattachement et propose d'examiner un compte en attente", () => {
    render(
      <AccountsTable
        agents={[
          createAgentApiRead({ id: 12, name: null }),
          createAgentApiRead({
            id: 13,
            name: "Paul Actif",
            status: "ACTIVATED",
            perimeter: createPerimeterApiRead(),
          }),
        ]}
        totalAgents={2}
        ariaLabelledBy="acces-titre"
      />
    );

    const [, pendingRow, activeRow] = screen.getAllByRole("row");
    expect(
      within(pendingRow).getByRole("link", { name: "Examiner" })
    ).toHaveAttribute("href", "/parametres/acces/12");
    expect(within(pendingRow).getAllByText("—")).toHaveLength(2);
    expect(
      within(activeRow).getByText("Département – DDETS Finistère")
    ).toBeInTheDocument();
    expect(
      within(activeRow).queryByRole("link", { name: "Examiner" })
    ).not.toBeInTheDocument();
  });

  it("signale un compte désactivé par un badge", () => {
    render(
      <AccountsTable
        agents={[
          createAgentApiRead({
            status: "DEACTIVATED",
            perimeter: createPerimeterApiRead(),
          }),
        ]}
        totalAgents={1}
        ariaLabelledBy="acces-titre"
      />
    );

    expect(screen.getByText("Désactivé")).toBeInTheDocument();
  });
});
