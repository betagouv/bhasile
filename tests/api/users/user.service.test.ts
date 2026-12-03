import { beforeEach, describe, expect, it, vi } from "vitest";

import { getAttachableAccount } from "@/app/api/users/user.service";

const mockFindUserAccountByEmail = vi.fn();

vi.mock("@/app/api/users/user.repository", () => ({
  findUserAccountByEmail: (...args: unknown[]) =>
    mockFindUserAccountByEmail(...args),
  upsertUser: vi.fn(),
}));

const unassignedAccount = {
  id: 30,
  isActivated: false,
  deactivatedAt: null,
  isSuperAdmin: false,
  operateurId: null,
  perimeterId: null,
};

describe("user.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getAttachableAccount", () => {
    it("renvoie null pour un email sans compte", async () => {
      mockFindUserAccountByEmail.mockResolvedValue(null);

      expect(await getAttachableAccount("theo@adoma.fr")).toBeNull();
    });

    it("renvoie un compte en attente sans périmètre ni opérateur", async () => {
      mockFindUserAccountByEmail.mockResolvedValue(unassignedAccount);

      expect(await getAttachableAccount("theo@adoma.fr")).toMatchObject({
        id: 30,
      });
    });

    it.each([
      ["un agent rattaché à un périmètre", { perimeterId: 3 }],
      ["un compte déjà opérateur", { operateurId: 2 }],
      ["un superadmin", { isSuperAdmin: true }],
      ["un compte actif", { isActivated: true }],
      ["un compte désactivé", { deactivatedAt: new Date("2026-10-01") }],
    ])("refuse en 409 %s", async (_, overrides) => {
      mockFindUserAccountByEmail.mockResolvedValue({
        ...unassignedAccount,
        ...overrides,
      });

      await expect(getAttachableAccount("theo@adoma.fr")).rejects.toMatchObject(
        { status: 409 }
      );
    });
  });
});
