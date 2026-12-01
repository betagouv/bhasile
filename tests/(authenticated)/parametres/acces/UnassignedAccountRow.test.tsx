import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UnassignedAccountRow } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/UnassignedAccountRow";
import { UnassignedAccountApiRead } from "@/types/unassigned-account.type";

const account: UnassignedAccountApiRead = {
  id: 30,
  email: "jules+test@adoma.fr",
  name: "Jules Contact",
  contactStructures: ["PAR-0123 – CADA Paris", "PAR-0456"],
  lastConnection: "2026-11-20T10:00:00.000Z",
};

const renderRow = (overrides: Partial<UnassignedAccountApiRead> = {}) =>
  render(
    <table>
      <tbody>
        <UnassignedAccountRow account={{ ...account, ...overrides }} />
      </tbody>
    </table>
  );

describe("UnassignedAccountRow", () => {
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
