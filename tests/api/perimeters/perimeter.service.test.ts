import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  addPerimeter,
  getPerimeters,
  getZoneOptions,
} from "@/app/api/perimeters/perimeter.service";

const mockFindPerimeters = vi.fn();
const mockFindPerimeterIdByName = vi.fn();
const mockCreatePerimeter = vi.fn();
const mockCreatePerimeterCreationEvent = vi.fn();
const mockFindDepartements = vi.fn();
const mockFindRegions = vi.fn();

vi.mock("@/app/api/perimeters/perimeter.repository", () => ({
  findPerimeters: (...args: unknown[]) => mockFindPerimeters(...args),
  findPerimeterIdByName: (...args: unknown[]) =>
    mockFindPerimeterIdByName(...args),
  createPerimeter: (...args: unknown[]) => mockCreatePerimeter(...args),
}));

vi.mock("@/app/api/departements/departement.repository", () => ({
  findDepartements: (...args: unknown[]) => mockFindDepartements(...args),
}));

vi.mock("@/app/api/regions/region.repository", () => ({
  findRegions: (...args: unknown[]) => mockFindRegions(...args),
}));

vi.mock("@/app/api/user-actions/user-action.service", () => ({
  createPerimeterCreationEvent: (...args: unknown[]) =>
    mockCreatePerimeterCreationEvent(...args),
}));

const finistere = {
  scope: "DEPARTEMENT" as const,
  departementNumero: "29",
  name: "DDETS Finistère",
};

describe("perimeter.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("décrit la zone de chaque périmètre", async () => {
    mockFindPerimeters.mockResolvedValue([
      {
        id: 1,
        name: "DDETS Finistère",
        grants: [
          {
            scope: "DEPARTEMENT",
            departementNumero: "29",
            regionId: null,
            departement: { name: "Finistère" },
            region: null,
          },
        ],
      },
      {
        id: 2,
        name: "DREETS Bretagne",
        grants: [
          {
            scope: "REGION",
            departementNumero: null,
            regionId: 5,
            departement: null,
            region: { name: "Bretagne", departements: [] },
          },
        ],
      },
      { id: 3, name: "Lecture nationale", grants: [] },
    ]);

    expect(await getPerimeters()).toEqual([
      {
        id: 1,
        name: "DDETS Finistère",
        scope: "DEPARTEMENT",
        zoneKey: "DEPARTEMENT:29",
        zoneLabel: "29 – Finistère",
        zoneName: "Finistère",
      },
      {
        id: 2,
        name: "DREETS Bretagne",
        scope: "REGION",
        zoneKey: "REGION:5",
        zoneLabel: "Bretagne",
        zoneName: "Bretagne",
      },
      {
        id: 3,
        name: "Lecture nationale",
        scope: "NATIONAL",
        zoneKey: null,
        zoneLabel: "National",
        zoneName: null,
      },
    ]);
  });

  it("présente sans zone un périmètre dont le binôme est incomplet", async () => {
    mockFindPerimeters.mockResolvedValue([
      {
        id: 9,
        name: "Périmètre incomplet",
        grants: [
          {
            scope: "DEPARTEMENT",
            departementNumero: null,
            regionId: null,
            departement: null,
            region: null,
          },
        ],
      },
    ]);

    expect(await getPerimeters()).toEqual([
      {
        id: 9,
        name: "Périmètre incomplet",
        scope: null,
        zoneKey: null,
        zoneLabel: "Sans zone",
        zoneName: null,
      },
    ]);
  });

  it("liste les départements puis les régions comme zones possibles", async () => {
    mockFindDepartements.mockResolvedValue([
      { numero: "29", name: "Finistère" },
    ]);
    mockFindRegions.mockResolvedValue([
      { id: 5, name: "Bretagne", departements: [{ numero: "29" }] },
    ]);

    expect(await getZoneOptions()).toEqual([
      { scope: "DEPARTEMENT", id: "29", name: "Finistère" },
      {
        scope: "REGION",
        id: "5",
        name: "Bretagne",
        departementNumeros: ["29"],
      },
    ]);
  });

  it("refuse un nom de périmètre déjà pris", async () => {
    mockFindPerimeterIdByName.mockResolvedValue({ id: 1 });

    await expect(addPerimeter(finistere, "POST")).rejects.toMatchObject({
      status: 409,
    });
    expect(mockCreatePerimeter).not.toHaveBeenCalled();
  });

  it("crée un périmètre admin sur une zone déjà couverte, sous un autre nom, le trace et renvoie son id", async () => {
    mockFindPerimeterIdByName.mockResolvedValue(null);
    mockCreatePerimeter.mockResolvedValue({ id: 7 });

    await expect(
      addPerimeter({ ...finistere, name: "DDETS Finistère – SIAO" }, "POST")
    ).resolves.toEqual({ id: 7 });

    expect(mockCreatePerimeter).toHaveBeenCalledWith(
      { ...finistere, name: "DDETS Finistère – SIAO" },
      "ADMIN"
    );
    expect(mockCreatePerimeterCreationEvent).toHaveBeenCalledWith("POST", {
      perimeterId: "7",
      name: "DDETS Finistère – SIAO",
    });
  });
});
