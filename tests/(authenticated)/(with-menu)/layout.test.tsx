import { ReactElement } from "react";
import {
  createNationalAgent,
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import RootLayout from "@/app/(authenticated)/(with-menu)/layout";
import { Menu } from "@/app/components/Menu";
import { SessionUser } from "@/types/global";

const mockAuth = vi.fn();
const mockGetReadableStructureIdsSample = vi.fn();
const mockGetReadableCpomIdsSample = vi.fn();

vi.mock("@/lib/next-auth/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/app/api/structures/structure.service", () => ({
  getReadableStructureIdsSample: (...args: unknown[]) =>
    mockGetReadableStructureIdsSample(...args),
}));

vi.mock("@/app/api/cpoms/cpom.service", () => ({
  getReadableCpomIdsSample: (...args: unknown[]) =>
    mockGetReadableCpomIdsSample(...args),
}));

vi.mock("@/app/components/Menu", () => ({
  Menu: () => null,
}));

const renderLayoutMenuProps = async (user: SessionUser) => {
  mockAuth.mockResolvedValue({ user });
  const layout = (await RootLayout({ children: null })) as ReactElement<{
    children: ReactElement[];
  }>;
  const menu = layout.props.children.find(
    (child) => child.type === Menu
  ) as ReactElement<{ readableEntities?: unknown }>;
  return menu.props;
};

describe("(with-menu) layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetReadableStructureIdsSample.mockResolvedValue([4]);
    mockGetReadableCpomIdsSample.mockResolvedValue([7, 8]);
  });

  it("ne calcule pas d'échantillon d'entités pour un agent", async () => {
    const menuProps = await renderLayoutMenuProps(createNationalAgent());

    expect(menuProps.readableEntities).toBeUndefined();
    expect(mockGetReadableStructureIdsSample).not.toHaveBeenCalled();
    expect(mockGetReadableCpomIdsSample).not.toHaveBeenCalled();
  });

  it("transmet au menu l'échantillon des structures et CPOM d'un opérateur", async () => {
    const operateurUser = createSessionUser({
      operateurId: 3,
      isAgent: false,
      grants: [createSessionGrant({ departementNumeros: ["59"] })],
    });

    const menuProps = await renderLayoutMenuProps(operateurUser);

    expect(menuProps.readableEntities).toEqual({
      structureIds: [4],
      cpomIds: [7, 8],
    });
  });
});
