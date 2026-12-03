import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getAttachableAccount,
  getUnassignedAccountsList,
} from "@/app/api/users/user.service";

const mockFindUserAccountByEmail = vi.fn();
const mockFindUnassignedAccounts = vi.fn();
const mockGetContactStructuresByEmail = vi.fn();

vi.mock("@/app/api/users/user.repository", () => ({
  findUserAccountByEmail: (...args: unknown[]) =>
    mockFindUserAccountByEmail(...args),
  findUnassignedAccounts: (...args: unknown[]) =>
    mockFindUnassignedAccounts(...args),
  countUnassignedAccounts: vi.fn(),
  upsertUser: vi.fn(),
}));

vi.mock("@/app/api/contacts/contact.service", () => ({
  getContactStructuresByEmail: (...args: unknown[]) =>
    mockGetContactStructuresByEmail(...args),
}));

const unassignedAccount = {
  id: 30,
  isActivated: false,
  deactivatedAt: null,
  isSuperAdmin: false,
  operateurId: null,
  perimeterId: null,
};

const defaultQuery = {
  page: 0,
  search: null,
  column: null,
  direction: null,
};

describe("user.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetContactStructuresByEmail.mockResolvedValue(new Map());
  });

  describe("getAttachableAccount", () => {
    it("renvoie null pour un email sans compte", async () => {
      mockFindUserAccountByEmail.mockResolvedValue(null);

      expect(await getAttachableAccount("theo@adoma.fr")).toBeNull();
    });

    it("renvoie un utilisateur en attente", async () => {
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

  describe("getUnassignedAccountsList", () => {
    beforeEach(() => {
      mockFindUnassignedAccounts.mockResolvedValue([
        {
          id: 1,
          email: "ancien@gouv.fr",
          name: "Ancien",
          lastConnection: new Date("2026-09-01"),
        },
        {
          id: 2,
          email: "jules@adoma.fr",
          name: "Jules Contact",
          lastConnection: new Date("2026-11-20"),
        },
      ]);
      mockGetContactStructuresByEmail.mockResolvedValue(
        new Map([["jules@adoma.fr", ["PAR-0123 – CADA Paris"]]])
      );
    });

    it("donne les structures des contacts et place les connexions récentes en premier", async () => {
      const { accounts, totalAccounts } =
        await getUnassignedAccountsList(defaultQuery);

      expect(mockGetContactStructuresByEmail).toHaveBeenCalledWith([
        "ancien@gouv.fr",
        "jules@adoma.fr",
      ]);
      expect(totalAccounts).toBe(2);
      expect(
        accounts.map(({ id, contactStructures }) => [id, contactStructures])
      ).toEqual([
        [2, ["PAR-0123 – CADA Paris"]],
        [1, []],
      ]);
    });

    it("cherche dans l'email et le nom", async () => {
      const { accounts } = await getUnassignedAccountsList({
        ...defaultQuery,
        search: "ancien",
      });

      expect(accounts.map(({ id }) => id)).toEqual([1]);
    });
  });
});
