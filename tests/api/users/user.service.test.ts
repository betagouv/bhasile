import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getAttachableAccount,
  getUnassignedAccountsList,
  refuseUnassignedAccount,
} from "@/app/api/users/user.service";

const mockFindUserAccountByEmail = vi.fn();
const mockFindUnassignedAccounts = vi.fn();
const mockFindPendingUnassignedAccountById = vi.fn();
const mockDeactivateUser = vi.fn();
const mockGetContactStructuresByEmail = vi.fn();
const mockCreateAgentAccessEvent = vi.fn();

vi.mock("@/app/api/users/user.repository", () => ({
  findUserAccountByEmail: (...args: unknown[]) =>
    mockFindUserAccountByEmail(...args),
  findUnassignedAccounts: (...args: unknown[]) =>
    mockFindUnassignedAccounts(...args),
  findPendingUnassignedAccountById: (...args: unknown[]) =>
    mockFindPendingUnassignedAccountById(...args),
  deactivateUser: (...args: unknown[]) => mockDeactivateUser(...args),
  countUnassignedAccounts: vi.fn(),
  upsertUser: vi.fn(),
}));

vi.mock("@/app/api/user-actions/user-action.service", () => ({
  createAgentAccessEvent: (...args: unknown[]) =>
    mockCreateAgentAccessEvent(...args),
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
  status: null,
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

      expect(await getAttachableAccount("theo@adoma.fr")).toEqual({
        id: 30,
        status: "PENDING",
      });
    });

    it("renvoie un utilisateur refusé", async () => {
      mockFindUserAccountByEmail.mockResolvedValue({
        ...unassignedAccount,
        deactivatedAt: new Date("2026-10-01"),
      });

      expect(await getAttachableAccount("theo@adoma.fr")).toEqual({
        id: 30,
        status: "DEACTIVATED",
      });
    });

    it.each([
      ["un agent rattaché à un périmètre", { perimeterId: 3 }],
      ["un compte déjà opérateur", { operateurId: 2 }],
      ["un superadmin", { isSuperAdmin: true }],
      ["un compte actif", { isActivated: true }],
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
          isActivated: false,
          deactivatedAt: new Date("2026-10-01"),
          lastConnection: new Date("2026-09-01"),
        },
        {
          id: 2,
          email: "jules@adoma.fr",
          name: "Jules Contact",
          isActivated: false,
          deactivatedAt: null,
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

    it("compte les utilisateurs en attente et refusés, et filtre par statut", async () => {
      const { accounts, statusCounts } = await getUnassignedAccountsList({
        ...defaultQuery,
        status: "DEACTIVATED",
      });

      expect(statusCounts).toMatchObject({ PENDING: 1, DEACTIVATED: 1 });
      expect(accounts.map(({ id }) => id)).toEqual([1]);
    });

    it("cherche dans l'email et le nom", async () => {
      const { accounts } = await getUnassignedAccountsList({
        ...defaultQuery,
        search: "ancien",
      });

      expect(accounts.map(({ id }) => id)).toEqual([1]);
    });
  });

  describe("refuseUnassignedAccount", () => {
    it("désactive un utilisateur en attente et trace le refus", async () => {
      mockFindPendingUnassignedAccountById.mockResolvedValue({ id: 30 });

      await refuseUnassignedAccount(30, "PUT");

      expect(mockDeactivateUser).toHaveBeenCalledWith(30, expect.any(Date));
      expect(mockCreateAgentAccessEvent).toHaveBeenCalledWith("PUT", {
        targetUserId: "30",
        from: "En attente",
        to: "Refusé",
      });
    });

    it("renvoie une 404 pour un compte qui n'est pas en attente sans accès", async () => {
      mockFindPendingUnassignedAccountById.mockResolvedValue(null);

      await expect(refuseUnassignedAccount(30, "PUT")).rejects.toMatchObject({
        status: 404,
      });
      expect(mockDeactivateUser).not.toHaveBeenCalled();
    });
  });
});
