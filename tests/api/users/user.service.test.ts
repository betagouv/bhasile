import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  countPending,
  getAttachableAccount,
  getPendingAccountsList,
  refusePendingAccount,
} from "@/app/api/users/user.service";

const mockFindUserAccountByEmail = vi.fn();
const mockFindUnassignedAccounts = vi.fn();
const mockFindUnassignedPendingAccountById = vi.fn();
const mockDeactivateUser = vi.fn();
const mockGetContactStructuresByEmail = vi.fn();
const mockCreateAgentAccessEvent = vi.fn();

vi.mock("@/app/api/users/user.repository", () => ({
  findUserAccountByEmail: (...args: unknown[]) =>
    mockFindUserAccountByEmail(...args),
  findUnassignedAccounts: (...args: unknown[]) =>
    mockFindUnassignedAccounts(...args),
  findUnassignedPendingAccountById: (...args: unknown[]) =>
    mockFindUnassignedPendingAccountById(...args),
  deactivateUser: (...args: unknown[]) => mockDeactivateUser(...args),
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

    it.each([
      ["en attente", null, "PENDING"],
      ["désactivé", new Date("2026-10-01"), "DEACTIVATED"],
    ])("renvoie un utilisateur %s", async (_, deactivatedAt, status) => {
      mockFindUserAccountByEmail.mockResolvedValue({
        ...unassignedAccount,
        deactivatedAt,
      });

      expect(await getAttachableAccount("theo@adoma.fr")).toEqual({
        id: 30,
        status,
      });
    });

    it("renvoie un contact de structure en attente avec le statut « Contact »", async () => {
      mockFindUserAccountByEmail.mockResolvedValue(unassignedAccount);
      mockGetContactStructuresByEmail.mockResolvedValue(
        new Map([["theo@adoma.fr", [{ id: 1 }]]])
      );

      expect(await getAttachableAccount("theo@adoma.fr")).toEqual({
        id: 30,
        status: "CONTACT",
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

  describe("getPendingAccountsList", () => {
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
        {
          id: 3,
          email: "theo@adoma.fr",
          name: "Théo",
          isActivated: false,
          deactivatedAt: null,
          lastConnection: new Date("2026-08-01"),
        },
        {
          id: 4,
          email: "jeanne@finistere.gouv.fr",
          name: "Jeanne",
          isActivated: false,
          deactivatedAt: null,
          lastConnection: new Date("2026-10-15"),
        },
      ]);
      mockGetContactStructuresByEmail.mockResolvedValue(
        new Map([["jules@adoma.fr", [{ id: 1 }]]])
      );
    });

    it("écarte les contacts de structure, place les connexions récentes en premier et les désactivés à la fin", async () => {
      const { accounts, totalAccounts } =
        await getPendingAccountsList(defaultQuery);

      expect(mockGetContactStructuresByEmail).toHaveBeenCalledWith([
        "ancien@gouv.fr",
        "jules@adoma.fr",
        "theo@adoma.fr",
        "jeanne@finistere.gouv.fr",
      ]);
      expect(totalAccounts).toBe(3);
      expect(accounts.map(({ id }) => id)).toEqual([4, 3, 1]);
    });

    it("compte les utilisateurs en attente et désactivés, et filtre par statut", async () => {
      const { accounts, statusCounts } = await getPendingAccountsList({
        ...defaultQuery,
        status: "DEACTIVATED",
      });

      expect(statusCounts).toMatchObject({ PENDING: 2, DEACTIVATED: 1 });
      expect(accounts.map(({ id }) => id)).toEqual([1]);
      expect(await countPending()).toBe(2);
    });

    it("cherche dans l'email et le nom", async () => {
      const { accounts } = await getPendingAccountsList({
        ...defaultQuery,
        search: "ancien",
      });

      expect(accounts.map(({ id }) => id)).toEqual([1]);
    });
  });

  describe("refusePendingAccount", () => {
    it("désactive un utilisateur sans accès en attente et trace le refus", async () => {
      mockFindUnassignedPendingAccountById.mockResolvedValue({ id: 30 });

      await refusePendingAccount(30, "PUT");

      expect(mockDeactivateUser).toHaveBeenCalledWith(30, expect.any(Date));
      expect(mockCreateAgentAccessEvent).toHaveBeenCalledWith("PUT", {
        targetUserId: "30",
        from: "En attente",
        to: "Désactivé",
      });
    });

    it("renvoie une 404 pour un compte qui n'est pas un utilisateur sans accès en attente", async () => {
      mockFindUnassignedPendingAccountById.mockResolvedValue(null);

      await expect(refusePendingAccount(30, "PUT")).rejects.toMatchObject({
        status: 404,
      });
      expect(mockDeactivateUser).not.toHaveBeenCalled();
    });
  });
});
