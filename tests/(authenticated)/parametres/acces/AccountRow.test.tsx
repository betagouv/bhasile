import { render, screen, within } from "@testing-library/react";
import { createAgentApiRead } from "tests/test-utils/factories/agent.factory";
import { describe, expect, it } from "vitest";

import { AccountRow } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/AccountRow";
import { AgentApiRead } from "@/types/agent.type";

const renderRow = (account: AgentApiRead) =>
  render(
    <table>
      <tbody>
        <AccountRow
          account={account}
          href="/parametres/acces/12"
          cells={["Département – DDETS Finistère"]}
        />
      </tbody>
    </table>
  );

describe("AccountRow", () => {
  it("affiche les cellules propres au type de compte et propose d'examiner un compte en attente", () => {
    renderRow(createAgentApiRead({ name: null }));

    const row = screen.getByRole("row");
    expect(within(row).getByRole("link", { name: "Examiner" })).toHaveAttribute(
      "href",
      "/parametres/acces/12"
    );
    expect(within(row).getByText("—")).toBeInTheDocument();
    expect(
      within(row).getByText("Département – DDETS Finistère")
    ).toBeInTheDocument();
  });

  it("ne propose pas d'examiner un compte actif", () => {
    renderRow(createAgentApiRead({ status: "ACTIVATED" }));

    expect(
      screen.queryByRole("link", { name: "Examiner" })
    ).not.toBeInTheDocument();
  });

  it("grise un compte désactivé sans badge", () => {
    renderRow(createAgentApiRead({ status: "DEACTIVATED" }));

    expect(screen.getByRole("row")).toHaveClass("bg-contrast-grey");
    expect(screen.queryByText("Désactivé")).not.toBeInTheDocument();
  });
});
