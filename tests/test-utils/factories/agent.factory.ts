import { AgentApiRead, PerimeterApiRead } from "@/types/agent.type";

export const createPerimeterApiRead = (
  overrides: Partial<PerimeterApiRead> = {}
): PerimeterApiRead => ({
  id: 3,
  name: "DDETS Finistère",
  scope: "DEPARTEMENT",
  zoneKey: "DEPARTEMENT:29",
  zoneLabel: "29 – Finistère",
  zoneName: "Finistère",
  ...overrides,
});

export const createMorbihanPerimeterApiRead = (): PerimeterApiRead =>
  createPerimeterApiRead({
    id: 7,
    name: "DDETS Morbihan",
    zoneKey: "DEPARTEMENT:56",
    zoneLabel: "56 – Morbihan",
    zoneName: "Morbihan",
  });

export const createBretagnePerimeterApiRead = (): PerimeterApiRead =>
  createPerimeterApiRead({
    id: 5,
    name: "DREETS Bretagne",
    scope: "REGION",
    zoneKey: "REGION:53",
    zoneLabel: "Bretagne",
    zoneName: "Bretagne",
  });

export const createNationalPerimeterApiRead = (): PerimeterApiRead =>
  createPerimeterApiRead({
    id: 1,
    name: "Administration centrale",
    scope: "NATIONAL",
    zoneKey: null,
    zoneLabel: "National",
    zoneName: null,
  });

export const createAgentApiRead = (
  overrides: Partial<AgentApiRead> = {}
): AgentApiRead => ({
  id: 12,
  email: "agent@finistere.gouv.fr",
  name: "Jeanne Agent",
  status: "PENDING",
  perimeter: null,
  lastConnection: "2026-11-02T09:00:00.000Z",
  ...overrides,
});
