import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getAttachableAccount,
  getPendingAccountsList,
  refusePendingAccount,
} from "@/app/api/users/user.service";

const mockFindUserAccountByEmail = vi.fn();
const mockFindPendingAccounts = vi.fn();
const mockFindPendingAccountById = vi.fn();
const mockDeactivateUser = vi.fn();
const mockGetContactStructuresByEmail = vi.fn();
const mockCreateAgentAccessEvent = vi.fn();
const mockCreateOperateurAccessEvent = vi.fn();

vi.mock("@/app/api/users/user.repository", () => ({
  findUserAccountByEmail: (...args: unknown[]) =>
    mockFindUserAccountByEmail(...args),
  findPendingAccounts: (...args: unknown[]) => mockFindPendingAccounts(...args),
  findPendingAccountById: (...args: unknown[]) =>
    mockFindPendingAccountById(...args),
  deactivateUser: (...args: unknown[]) => mockDeactivateUser(...args),
  countPendingAccounts: vi.fn(),
  upsertUser: vi.fn(),
}));

vi.mock("@/app/api/user-actions/user-action.service", () => ({
  createAgentAccessEvent: (...args: unknown[]) =>
    mockCreateAgentAccessEvent(...args),
  createOperateurAccessEvent: (...args: unknown[]) =>
    mockCreateOperateurAccessEvent(...args),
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

  describe("getPendingAccountsList", () => {
    beforeEach(() => {
      mockFindPendingAccounts.mockResolvedValue([
        {
          id: 1,
          email: "ancien@gouv.fr",
          name: "Ancien",
          isActivated: false,
          deactivatedAt: new Date("2026-10-01"),
          lastConnection: new Date("2026-09-01"),
          perimeter: null,
          operateur: null,
        },
        {
          id: 2,
          email: "jules@adoma.fr",
          name: "Jules Contact",
          isActivated: false,
          deactivatedAt: null,
          lastConnection: new Date("2026-11-20"),
          perimeter: null,
          operateur: null,
        },
        {
          id: 3,
          email: "theo@adoma.fr",
          name: "Théo Demande",
          isActivated: false,
          deactivatedAt: null,
          lastConnection: new Date("2026-08-01"),
          perimeter: null,
          operateur: { name: "Adoma" },
        },
        {
          id: 4,
          email: "agent@finistere.gouv.fr",
          name: "Jeanne Demande",
          isActivated: false,
          deactivatedAt: null,
          lastConnection: new Date("2026-07-01"),
          perimeter: { name: "DDETS Finistère" },
          operateur: null,
        },
      ]);
      mockGetContactStructuresByEmail.mockResolvedValue(
        new Map([["jules@adoma.fr", ["PAR-0123 – CADA Paris"]]])
      );
    });

    it("donne les structures des contacts et place les connexions récentes en premier", async () => {
      const { accounts, totalAccounts } =
        await getPendingAccountsList(defaultQuery);

      expect(mockGetContactStructuresByEmail).toHaveBeenCalledWith([
        "ancien@gouv.fr",
        "jules@adoma.fr",
        "theo@adoma.fr",
        "agent@finistere.gouv.fr",
      ]);
      expect(totalAccounts).toBe(4);
      expect(
        accounts.map(({ id, contactStructures }) => [id, contactStructures])
      ).toEqual([
        [2, ["PAR-0123 – CADA Paris"]],
        [1, []],
        [3, []],
        [4, []],
      ]);
    });

    it("donne la demande d'un compte rattaché et trie les profils demandes d'abord", async () => {
      const { accounts } = await getPendingAccountsList({
        ...defaultQuery,
        column: "profile",
        direction: "asc",
      });

      expect(accounts.map(({ id, request }) => [id, request])).toEqual([
        [4, { kind: "agent", targetName: "DDETS Finistère" }],
        [3, { kind: "operateur", targetName: "Adoma" }],
        [2, null],
        [1, null],
      ]);
    });

    it("compte les utilisateurs en attente et refusés, et filtre par statut", async () => {
      const { accounts, statusCounts } = await getPendingAccountsList({
        ...defaultQuery,
        status: "DEACTIVATED",
      });

      expect(statusCounts).toMatchObject({ PENDING: 3, DEACTIVATED: 1 });
      expect(accounts.map(({ id }) => id)).toEqual([1]);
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
    it("désactive un utilisateur en attente et trace le refus", async () => {
      mockFindPendingAccountById.mockResolvedValue({
        id: 30,
        operateurId: null,
      });

      await refusePendingAccount(30, "PUT");

      expect(mockDeactivateUser).toHaveBeenCalledWith(30, expect.any(Date));
      expect(mockCreateAgentAccessEvent).toHaveBeenCalledWith("PUT", {
        targetUserId: "30",
        from: "En attente",
        to: "Refusé",
      });
    });

    it("trace le refus d'une demande opérateur comme un accès opérateur", async () => {
      mockFindPendingAccountById.mockResolvedValue({ id: 30, operateurId: 4 });

      await refusePendingAccount(30, "PUT");

      expect(mockCreateOperateurAccessEvent).toHaveBeenCalledWith(
        "PUT",
        expect.objectContaining({ to: "Refusé" })
      );
      expect(mockCreateAgentAccessEvent).not.toHaveBeenCalled();
    });

    it("renvoie une 404 pour un compte qui n'est pas en attente", async () => {
      mockFindPendingAccountById.mockResolvedValue(null);

      await expect(refusePendingAccount(30, "PUT")).rejects.toMatchObject({
        status: 404,
      });
      expect(mockDeactivateUser).not.toHaveBeenCalled();
    });
  });
});
