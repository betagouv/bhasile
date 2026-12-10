import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  addOperateurUser,
  getOperateurUsersList,
  updateOperateurUserAccess,
} from "@/app/api/operateur-users/operateur-user.service";

const mockFindOperateurUsers = vi.fn();
const mockFindOperateurUserById = vi.fn();
const mockCreateOperateurUser = vi.fn();
const mockActivateOperateurUser = vi.fn();
const mockResetOperateurUserToContact = vi.fn();
const mockGetAttachableAccount = vi.fn();
const mockDeactivateUser = vi.fn();
const mockFindGrantableStructures = vi.fn();
const mockFindRegions = vi.fn();
const mockFindDepartements = vi.fn();
const mockFindOperateurId = vi.fn();
const mockCreateOperateurAccessEvent = vi.fn();
const mockGetContactStructuresByEmail = vi.fn();

vi.mock("@/app/api/operateur-users/operateur-user.repository", () => ({
  findOperateurUsers: (...args: unknown[]) => mockFindOperateurUsers(...args),
  findOperateurUserById: (...args: unknown[]) =>
    mockFindOperateurUserById(...args),
  createOperateurUser: (...args: unknown[]) => mockCreateOperateurUser(...args),
  activateOperateurUser: (...args: unknown[]) =>
    mockActivateOperateurUser(...args),
  resetOperateurUserToContact: (...args: unknown[]) =>
    mockResetOperateurUserToContact(...args),
}));

vi.mock("@/app/api/users/user.repository", () => ({
  deactivateUser: (...args: unknown[]) => mockDeactivateUser(...args),
}));

vi.mock("@/app/api/users/user.service", () => ({
  getAttachableAccount: (...args: unknown[]) =>
    mockGetAttachableAccount(...args),
}));

vi.mock("@/app/api/structures/structure.repository", () => ({
  findGrantableStructures: (...args: unknown[]) =>
    mockFindGrantableStructures(...args),
}));

vi.mock("@/app/api/departements/departement.repository", () => ({
  findDepartements: (...args: unknown[]) => mockFindDepartements(...args),
}));

vi.mock("@/app/api/operateurs/operateur.repository", () => ({
  findOperateurId: (...args: unknown[]) => mockFindOperateurId(...args),
}));

vi.mock("@/app/api/regions/region.repository", () => ({
  findRegions: (...args: unknown[]) => mockFindRegions(...args),
}));

vi.mock("@/app/api/contacts/contact.service", () => ({
  getContactStructuresByEmail: (...args: unknown[]) =>
    mockGetContactStructuresByEmail(...args),
}));

vi.mock("@/app/api/user-actions/user-action.service", () => ({
  createOperateurAccessEvent: (...args: unknown[]) =>
    mockCreateOperateurAccessEvent(...args),
}));

const adoma = { id: 4, name: "Adoma" };
const departementGrant = {
  role: "EDITEUR",
  scope: "DEPARTEMENT",
  regionId: null,
  departementNumero: "29",
  structureId: null,
  region: null,
  departement: { name: "Finistère" },
  structure: null,
};
const nationalGrant = {
  ...departementGrant,
  role: "LECTEUR",
  scope: "NATIONAL",
  departementNumero: null,
  departement: null,
};
const operateurUser = {
  id: 30,
  email: "theo@adoma.fr",
  name: "Théo Roques",
  isActivated: true,
  deactivatedAt: null,
  lastConnection: null,
  operateur: adoma,
  grants: [departementGrant],
};
const contactUser = {
  ...operateurUser,
  id: 40,
  email: "jules@adoma.fr",
  isActivated: false,
  operateur: null,
  grants: [],
};
const contactStructure = {
  id: 7,
  codeBhasile: "BRE-0007",
  departementAdministratif: "29",
  operateur: adoma,
};
const finistereAccess = {
  operateurId: 4,
  grants: [
    {
      scope: "DEPARTEMENT" as const,
      role: "EDITEUR" as const,
      departementNumero: "29",
    },
  ],
};

describe("operateur-user.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindGrantableStructures.mockResolvedValue([]);
    mockFindRegions.mockResolvedValue([]);
    mockFindDepartements.mockResolvedValue([
      { numero: "29", name: "Finistère" },
    ]);
    mockFindOperateurId.mockResolvedValue({ id: 4 });
    mockFindOperateurUserById.mockResolvedValue(operateurUser);
    mockGetContactStructuresByEmail.mockResolvedValue(
      new Map([["jules@adoma.fr", [contactStructure]]])
    );
  });

  describe("liste des comptes", () => {
    beforeEach(() => {
      mockFindOperateurUsers.mockResolvedValue([
        operateurUser,
        {
          ...operateurUser,
          id: 31,
          email: "nina@adoma.fr",
          grants: [nationalGrant],
        },
      ]);
    });

    it("résume les départements couverts, « tous » pour un accès national", async () => {
      const { operateurUsers } = await getOperateurUsersList({
        page: 0,
        search: null,
        status: null,
        departements: null,
        operateurs: null,
        column: "email",
        direction: "desc",
      });

      expect(
        operateurUsers.map(({ email, departementNumeros }) => [
          email,
          departementNumeros,
        ])
      ).toEqual([
        ["theo@adoma.fr", ["29"]],
        ["nina@adoma.fr", null],
      ]);
    });

    it("liste en « Contact » un utilisateur sans opérateur qui est contact, avec l'opérateur et les droits de ses structures", async () => {
      mockFindOperateurUsers.mockResolvedValue([
        contactUser,
        { ...contactUser, id: 41, email: "lea@gouv.fr" },
        {
          ...contactUser,
          id: 42,
          email: "ancien@adoma.fr",
          deactivatedAt: new Date("2026-10-01"),
        },
      ]);
      mockGetContactStructuresByEmail.mockResolvedValue(
        new Map([
          ["jules@adoma.fr", [contactStructure]],
          ["ancien@adoma.fr", [contactStructure]],
        ])
      );

      const { operateurUsers } = await getOperateurUsersList({
        page: 0,
        search: null,
        status: null,
        departements: "29",
        operateurs: "4",
        column: "email",
        direction: "asc",
      });

      expect(operateurUsers).toEqual([
        expect.objectContaining({ id: 42, status: "DEACTIVATED" }),
        expect.objectContaining({
          id: 40,
          status: "CONTACT",
          operateur: adoma,
          grants: [],
          contactGrants: [
            {
              scope: "STRUCTURE",
              role: "LECTEUR",
              structureId: 7,
              targetName: "BRE-0007",
            },
          ],
        }),
      ]);
    });

    it("trie par rôle le plus fort", async () => {
      const { operateurUsers } = await getOperateurUsersList({
        page: 0,
        search: null,
        status: null,
        departements: null,
        operateurs: null,
        column: "role",
        direction: "desc",
      });

      expect(operateurUsers.map(({ email }) => email)).toEqual([
        "theo@adoma.fr",
        "nina@adoma.fr",
      ]);
    });

    it("garde pour une zone les comptes qui la couvrent et les comptes nationaux", async () => {
      const { operateurUsers } = await getOperateurUsersList({
        page: 0,
        search: null,
        status: null,
        departements: "56",
        operateurs: null,
        column: null,
        direction: null,
      });

      expect(operateurUsers.map(({ id }) => id)).toEqual([31]);
    });

    it("garde pour un opérateur les seuls comptes qui lui sont rattachés", async () => {
      mockFindOperateurUsers.mockResolvedValue([
        operateurUser,
        { ...operateurUser, id: 32, operateur: { id: 5, name: "Coallia" } },
      ]);

      const { operateurUsers } = await getOperateurUsersList({
        page: 0,
        search: null,
        status: null,
        departements: null,
        operateurs: "5",
        column: null,
        direction: null,
      });

      expect(operateurUsers.map(({ id }) => id)).toEqual([32]);
    });
  });

  it("crée un compte opérateur absent de la base et trace ses accès", async () => {
    mockGetAttachableAccount.mockResolvedValue(null);
    mockCreateOperateurUser.mockResolvedValue({ id: 30 });

    await addOperateurUser(
      { email: "theo@adoma.fr", ...finistereAccess },
      "POST"
    );

    expect(mockCreateOperateurUser).toHaveBeenCalledWith(
      "theo@adoma.fr",
      4,
      finistereAccess.grants
    );
    expect(mockCreateOperateurAccessEvent).toHaveBeenCalledWith("POST", {
      targetUserId: "30",
      from: "Absent de Bhasile",
      to: "Actif · Adoma · Éditer Finistère",
    });
  });

  it("rattache à l'opérateur un utilisateur en attente et trace « En attente »", async () => {
    mockGetAttachableAccount.mockResolvedValue({ id: 30, status: "PENDING" });

    await addOperateurUser(
      { email: "theo@adoma.fr", ...finistereAccess },
      "POST"
    );

    expect(mockActivateOperateurUser).toHaveBeenCalledWith(
      30,
      4,
      finistereAccess.grants
    );
    expect(mockCreateOperateurUser).not.toHaveBeenCalled();
    expect(mockCreateOperateurAccessEvent).toHaveBeenCalledWith(
      "POST",
      expect.objectContaining({ targetUserId: "30", from: "En attente" })
    );
  });

  it.each([
    [
      "une région inconnue",
      { scope: "REGION" as const, role: "LECTEUR" as const, regionId: 9999 },
    ],
    [
      "un département inconnu",
      {
        scope: "DEPARTEMENT" as const,
        role: "LECTEUR" as const,
        departementNumero: "ZZ",
      },
    ],
    [
      "une structure introuvable ou hors application",
      { scope: "STRUCTURE" as const, role: "LECTEUR" as const, structureId: 7 },
    ],
  ])("refuse en 404 %s", async (_, grant) => {
    await expect(
      addOperateurUser(
        { email: "theo@adoma.fr", operateurId: 4, grants: [grant] },
        "POST"
      )
    ).rejects.toMatchObject({ status: 404 });
    expect(mockCreateOperateurUser).not.toHaveBeenCalled();
  });

  it("refuse en 404 un opérateur inconnu", async () => {
    mockFindOperateurId.mockResolvedValue(null);

    await expect(
      addOperateurUser({ email: "theo@adoma.fr", ...finistereAccess }, "POST")
    ).rejects.toMatchObject({ status: 404 });
    expect(mockCreateOperateurUser).not.toHaveBeenCalled();
  });

  it.each([
    ["fermée", { operateurId: 4, fermetureDate: new Date("2025-01-01") }],
    ["d'un autre opérateur", { operateurId: 9, fermetureDate: null }],
  ])("refuse une structure %s", async (_, structure) => {
    mockFindGrantableStructures.mockResolvedValue([
      { id: 7, departementAdministratif: "29", ...structure },
    ]);

    await expect(
      updateOperateurUserAccess(
        30,
        {
          status: "ACTIVATED",
          operateurId: 4,
          grants: [{ scope: "STRUCTURE", role: "LECTEUR", structureId: 7 }],
        },
        "PUT"
      )
    ).rejects.toMatchObject({ status: 400 });
    expect(mockActivateOperateurUser).not.toHaveBeenCalled();
  });

  it("refuse un accès déjà couvert par un droit plus large", async () => {
    mockFindRegions.mockResolvedValue([
      { id: 53, name: "Bretagne", departements: [{ numero: "29" }] },
    ]);

    await expect(
      updateOperateurUserAccess(
        30,
        {
          status: "ACTIVATED",
          operateurId: 4,
          grants: [
            { scope: "REGION", role: "EDITEUR", regionId: 53 },
            { scope: "DEPARTEMENT", role: "LECTEUR", departementNumero: "29" },
          ],
        },
        "PUT"
      )
    ).rejects.toMatchObject({ status: 400 });
  });

  it("remplace les accès d'un compte et trace l'avant-après", async () => {
    mockFindOperateurUserById
      .mockResolvedValueOnce(operateurUser)
      .mockResolvedValueOnce({ ...operateurUser, grants: [nationalGrant] });

    await updateOperateurUserAccess(
      30,
      {
        status: "ACTIVATED",
        operateurId: 4,
        grants: [{ scope: "NATIONAL", role: "LECTEUR" }],
      },
      "PUT"
    );

    expect(mockActivateOperateurUser).toHaveBeenCalledWith(30, 4, [
      { scope: "NATIONAL", role: "LECTEUR" },
    ]);
    expect(mockCreateOperateurAccessEvent).toHaveBeenCalledWith("PUT", {
      targetUserId: "30",
      from: "Actif · Adoma · Éditer Finistère",
      to: "Actif · Adoma · Voir tout le territoire",
    });
  });

  it("refuse en 409 de désactiver un compte déjà désactivé", async () => {
    mockFindOperateurUserById.mockResolvedValue({
      ...operateurUser,
      isActivated: false,
      deactivatedAt: new Date("2026-10-01"),
    });

    await expect(
      updateOperateurUserAccess(30, { status: "DEACTIVATED" }, "PUT")
    ).rejects.toMatchObject({ status: 409 });
    expect(mockDeactivateUser).not.toHaveBeenCalled();
  });

  it("désactive un compte opérateur en attente", async () => {
    mockFindOperateurUserById.mockResolvedValue({
      ...operateurUser,
      isActivated: false,
    });

    await updateOperateurUserAccess(30, { status: "DEACTIVATED" }, "PUT");

    expect(mockDeactivateUser).toHaveBeenCalledWith(30, expect.any(Date));
  });

  it("fait d'un contact un compte opérateur et trace « Contact »", async () => {
    mockFindOperateurUserById
      .mockResolvedValueOnce(contactUser)
      .mockResolvedValueOnce({ ...contactUser, ...operateurUser, id: 40 });

    await updateOperateurUserAccess(
      40,
      { status: "ACTIVATED", ...finistereAccess },
      "PUT"
    );

    expect(mockActivateOperateurUser).toHaveBeenCalledWith(
      40,
      4,
      finistereAccess.grants
    );
    expect(mockCreateOperateurAccessEvent).toHaveBeenCalledWith(
      "PUT",
      expect.objectContaining({ from: "Contact · Adoma" })
    );
  });

  it("redonne le statut de contact à un compte contact privé de tous ses accès", async () => {
    const operateurContact = { ...operateurUser, email: "jules@adoma.fr" };
    mockFindOperateurUserById
      .mockResolvedValueOnce(operateurContact)
      .mockResolvedValueOnce(contactUser);

    await updateOperateurUserAccess(
      30,
      { status: "ACTIVATED", operateurId: 4, grants: [] },
      "PUT"
    );

    expect(mockResetOperateurUserToContact).toHaveBeenCalledWith(30);
    expect(mockActivateOperateurUser).not.toHaveBeenCalled();
    expect(mockCreateOperateurAccessEvent).toHaveBeenCalledWith(
      "PUT",
      expect.objectContaining({ to: "Contact · Adoma" })
    );
  });

  it.each([
    ["qui n'est pas contact", operateurUser],
    [
      "dont la demande opérateur est en attente",
      { ...operateurUser, email: "jules@adoma.fr", isActivated: false },
    ],
  ])(
    "refuse en 400 de retirer tous ses accès à un compte %s",
    async (_, user) => {
      mockFindOperateurUserById.mockResolvedValue(user);

      await expect(
        updateOperateurUserAccess(
          30,
          { status: "ACTIVATED", operateurId: 4, grants: [] },
          "PUT"
        )
      ).rejects.toMatchObject({ status: 400 });
      expect(mockResetOperateurUserToContact).not.toHaveBeenCalled();
    }
  );

  it("refuse en 400 d'ajouter des accès sans opérateur", async () => {
    await expect(
      updateOperateurUserAccess(
        30,
        { status: "ACTIVATED", grants: finistereAccess.grants },
        "PUT"
      )
    ).rejects.toMatchObject({ status: 400 });
    expect(mockActivateOperateurUser).not.toHaveBeenCalled();
  });

  it.each([
    ["introuvable", null],
    [
      "sans opérateur et qui n'est pas contact",
      { ...contactUser, email: "lea@gouv.fr" },
    ],
  ])("renvoie une 404 pour un compte %s", async (_, user) => {
    mockFindOperateurUserById.mockResolvedValue(user);

    await expect(
      updateOperateurUserAccess(30, { status: "DEACTIVATED" }, "PUT")
    ).rejects.toMatchObject({ status: 404 });
  });
});
