import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createNationalAgent,
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { createStructure } from "tests/test-utils/structure.factory";
import { renderWithStructurePageProviders } from "tests/test-utils/structure-page-test.helpers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DescriptionBlock } from "@/app/(authenticated)/(with-menu)/structures/[id]/_components/_description/DescriptionBlock";
import { SessionUser } from "@/types/global";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useParams: () => ({}),
}));

describe("DescriptionBlock", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("propose à un agent éditeur de modifier le général, les contacts et les codes", async () => {
    await openEditMenu(createNationalAgent());

    expect(screen.getByText("Général, contacts et codes")).toBeInTheDocument();
  });

  it("ne propose pas les contacts à un opérateur éditeur", async () => {
    await openEditMenu(
      createSessionUser({
        operateurId: 1,
        grants: [createSessionGrant({ departementNumeros: ["75"] })],
      })
    );

    expect(screen.getByText("Général et codes")).toBeInTheDocument();
    expect(
      screen.queryByText("Général, contacts et codes")
    ).not.toBeInTheDocument();
  });
});

const openEditMenu = async (user: SessionUser) => {
  renderWithStructurePageProviders(
    createStructure({ id: 1 }),
    <DescriptionBlock />,
    user
  );
  await userEvent.click(screen.getByRole("button", { name: "Modifier" }));
};
