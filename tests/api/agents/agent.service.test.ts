import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  addAgent,
  getAgent,
  getAgentsList,
  updateAgentAccess,
} from "@/app/api/agents/agent.service";
import { DomainError } from "@/app/utils/domain-error.util";

const mockFindAgents = vi.fn();
const mockGetAttachableAccount = vi.fn();
const mockFindAgentById = vi.fn();
const mockCreateActivatedAgent = vi.fn();
const mockActivateAgent = vi.fn();
const mockDeactivateAgent = vi.fn();
const mockGetPerimeterOrThrow = vi.fn();
const mockCreateAgentAccessEvent = vi.fn();

vi.mock("@/app/api/agents/agent.repository", () => ({
  findAgents: (...args: unknown[]) => mockFindAgents(...args),
  findAgentById: (...args: unknown[]) => mockFindAgentById(...args),
  createActivatedAgent: (...args: unknown[]) =>
    mockCreateActivatedAgent(...args),
  activateAgent: (...args: unknown[]) => mockActivateAgent(...args),
}));

vi.mock("@/app/api/users/user.repository", () => ({
  deactivateUser: (...args: unknown[]) => mockDeactivateAgent(...args),
}));

vi.mock("@/app/api/users/user.service", () => ({
  getAttachableAccount: (...args: unknown[]) =>
    mockGetAttachableAccount(...args),
}));

vi.mock("@/app/api/perimeters/perimeter.service", () => ({
  getPerimeterOrThrow: (...args: unknown[]) => mockGetPerimeterOrThrow(...args),
}));

vi.mock("@/app/api/user-actions/user-action.service", () => ({
  createAgentAccessEvent: (...args: unknown[]) =>
    mockCreateAgentAccessEvent(...args),
}));

const finistere = {
  id: 3,
  name: "DDETS Finistère",
  grants: [
    {
      scope: "DEPARTEMENT",
      regionId: null,
      departementNumero: "29",
      region: null,
      departement: { name: "Finistère" },
    },
  ],
};
const bretagne = {
  id: 5,
  name: "DREETS Bretagne",
  grants: [
    {
      scope: "REGION",
      regionId: 53,
      departementNumero: null,
      region: {
        name: "Bretagne",
        departements: [{ numero: "29" }, { numero: "56" }],
      },
      departement: null,
    },
  ],
};
const nationalPerimeter = { id: 1, name: "DA", grants: [] };
const pendingAgent = {
  id: 12,
  email: "agent@finistere.gouv.fr",
  name: null,
  isActivated: false,
  deactivatedAt: null,
  lastConnection: null,
  perimeter: null,
};
const activeAgent = {
  ...pendingAgent,
  isActivated: true,
  perimeter: finistere,
};

const defaultQuery = {
  page: 0,
  search: null,
  status: null,
  departements: null,
  column: null,
  direction: null,
};

describe("agent.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPerimeterOrThrow.mockResolvedValue(finistere);
    mockFindAgentById.mockResolvedValue(pendingAgent);
  });

  describe("liste des comptes", () => {
    const deactivatedAgent = {
      ...activeAgent,
      id: 15,
      email: "ancien@bretagne.gouv.fr",
      isActivated: false,
      deactivatedAt: new Date("2026-10-01"),
      perimeter: bretagne,
    };
    const nationalAgent = {
      ...activeAgent,
      id: 16,
      email: "national@interieur.gouv.fr",
      name: "Nina National",
      perimeter: nationalPerimeter,
    };
    const finistereAgent = {
      ...activeAgent,
      id: 18,
      email: "finistere@finistere.gouv.fr",
    };
    const morbihanAgent = {
      ...activeAgent,
      id: 17,
      email: "morbihan@bretagne.gouv.fr",
      perimeter: bretagne,
    };

    beforeEach(() => {
      mockFindAgents.mockResolvedValue([
        deactivatedAgent,
        finistereAgent,
        nationalAgent,
        pendingAgent,
        morbihanAgent,
      ]);
    });

    it("place les comptes en attente, puis actifs, puis désactivés, chacun par rattachement", async () => {
      const { agents } = await getAgentsList(defaultQuery);

      expect(agents.map(({ id }) => id)).toEqual([12, 16, 17, 18, 15]);
    });

    it("compte les statuts avant le filtre de statut, et ne renvoie que le statut choisi", async () => {
      const { agents, totalAgents, statusCounts } = await getAgentsList({
        ...defaultQuery,
        status: "ACTIVATED",
      });

      expect(statusCounts).toEqual({
        PENDING: 1,
        ACTIVATED: 3,
        DEACTIVATED: 1,
      });
      expect(totalAgents).toBe(3);
      expect(agents.every(({ status }) => status === "ACTIVATED")).toBe(true);
    });

    it("garde pour une zone les périmètres qui la recoupent, les nationaux et les comptes sans périmètre", async () => {
      const { agents } = await getAgentsList({
        ...defaultQuery,
        departements: "56",
      });

      expect(agents.map(({ id }) => id).sort()).toEqual([12, 15, 16, 17]);
    });

    it("cherche dans l'email et le nom sans tenir compte des accents", async () => {
      const { agents } = await getAgentsList({
        ...defaultQuery,
        search: "nina",
      });

      expect(agents.map(({ id }) => id)).toEqual([16]);
    });

    it("trie sur une colonne demandée, sans regrouper par statut", async () => {
      const { agents } = await getAgentsList({
        ...defaultQuery,
        column: "email",
        direction: "desc",
      });

      expect(agents.map(({ email }) => email)).toEqual([
        "national@interieur.gouv.fr",
        "morbihan@bretagne.gouv.fr",
        "finistere@finistere.gouv.fr",
        "ancien@bretagne.gouv.fr",
        "agent@finistere.gouv.fr",
      ]);
    });
  });

  it("renvoie un compte avec son périmètre décrit", async () => {
    mockFindAgentById.mockResolvedValue(activeAgent);

    expect(await getAgent(12)).toMatchObject({
      id: 12,
      status: "ACTIVATED",
      perimeter: {
        id: 3,
        scope: "DEPARTEMENT",
        zoneLabel: "29 – Finistère",
        zoneName: "Finistère",
      },
    });
  });

  it("n'ajoute rien quand l'email a déjà un compte non rattachable", async () => {
    mockGetAttachableAccount.mockRejectedValue(
      new DomainError("Un compte existe déjà", 409)
    );

    await expect(
      addAgent({ email: "agent@gouv.fr", perimeterId: 3 }, "POST")
    ).rejects.toMatchObject({ status: 409 });
    expect(mockCreateActivatedAgent).not.toHaveBeenCalled();
    expect(mockActivateAgent).not.toHaveBeenCalled();
  });

  it("rattache à son périmètre un utilisateur en attente et trace « En attente »", async () => {
    mockGetAttachableAccount.mockResolvedValue({ id: 12, status: "PENDING" });

    await addAgent({ email: "agent@gouv.fr", perimeterId: 3 }, "POST");

    expect(mockActivateAgent).toHaveBeenCalledWith(12, 3);
    expect(mockCreateActivatedAgent).not.toHaveBeenCalled();
    expect(mockCreateAgentAccessEvent).toHaveBeenCalledWith("POST", {
      targetUserId: "12",
      from: "En attente",
      to: "Actif · DDETS Finistère",
    });
  });

  it("rattache un utilisateur refusé et trace « Refusé »", async () => {
    mockGetAttachableAccount.mockResolvedValue({
      id: 12,
      status: "DEACTIVATED",
    });

    await addAgent({ email: "agent@gouv.fr", perimeterId: 3 }, "POST");

    expect(mockActivateAgent).toHaveBeenCalledWith(12, 3);
    expect(mockCreateAgentAccessEvent).toHaveBeenCalledWith(
      "POST",
      expect.objectContaining({ from: "Refusé" })
    );
  });

  it("crée un agent absent de la base, activé dans son périmètre, et trace l'action", async () => {
    mockGetAttachableAccount.mockResolvedValue(null);
    mockCreateActivatedAgent.mockResolvedValue({ id: 20 });

    await addAgent({ email: "agent@gouv.fr", perimeterId: 3 }, "POST");

    expect(mockCreateActivatedAgent).toHaveBeenCalledWith("agent@gouv.fr", 3);
    expect(mockCreateAgentAccessEvent).toHaveBeenCalledWith("POST", {
      targetUserId: "20",
      from: "Absent de Bhasile",
      to: "Actif · DDETS Finistère",
    });
  });

  it("renvoie une 404 pour un compte qui n'est pas un agent gérable", async () => {
    mockFindAgentById.mockResolvedValue(null);

    await expect(
      updateAgentAccess(12, { status: "ACTIVATED", perimeterId: 3 }, "PUT")
    ).rejects.toMatchObject({ status: 404 });
    expect(mockActivateAgent).not.toHaveBeenCalled();
  });

  it("valide un agent en attente dans un périmètre et trace l'avant-après", async () => {
    await updateAgentAccess(12, { status: "ACTIVATED", perimeterId: 3 }, "PUT");

    expect(mockActivateAgent).toHaveBeenCalledWith(12, 3);
    expect(mockCreateAgentAccessEvent).toHaveBeenCalledWith("PUT", {
      targetUserId: "12",
      from: "En attente",
      to: "Actif · DDETS Finistère",
    });
  });

  it("refuse de désactiver un compte déjà désactivé", async () => {
    mockFindAgentById.mockResolvedValue({
      ...pendingAgent,
      deactivatedAt: new Date("2026-10-01"),
    });

    await expect(
      updateAgentAccess(12, { status: "DEACTIVATED" }, "PUT")
    ).rejects.toMatchObject({ status: 409 });
    expect(mockDeactivateAgent).not.toHaveBeenCalled();
  });

  it("désactive un agent en attente refusé", async () => {
    mockFindAgentById.mockResolvedValue(pendingAgent);

    await updateAgentAccess(12, { status: "DEACTIVATED" }, "PUT");

    expect(mockDeactivateAgent).toHaveBeenCalledWith(12, expect.any(Date));
  });

  it("désactive un agent en conservant son périmètre", async () => {
    mockFindAgentById.mockResolvedValue(activeAgent);

    await updateAgentAccess(12, { status: "DEACTIVATED" }, "PUT");

    expect(mockDeactivateAgent).toHaveBeenCalledWith(12, expect.any(Date));
    expect(mockCreateAgentAccessEvent).toHaveBeenCalledWith("PUT", {
      targetUserId: "12",
      from: "Actif · DDETS Finistère",
      to: "Désactivé · DDETS Finistère",
    });
  });
});
