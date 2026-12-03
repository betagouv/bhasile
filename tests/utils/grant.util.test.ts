import { describe, expect, it } from "vitest";

import { OperateurGrantApiWrite } from "@/schemas/api/operateur-user.schema";
import {
  findGrantConflict,
  formatGrantTargets,
  formatStrongestRole,
} from "@/utils/grant.util";

const zones = {
  getRegionDepartements: (regionId: number) =>
    regionId === 53 ? ["22", "29", "35", "56"] : [],
  getStructureDepartement: (structureId: number) =>
    structureId === 7 ? "29" : null,
};

const bretagne = (role: OperateurGrantApiWrite["role"]) =>
  ({ scope: "REGION", role, regionId: 53 }) as const;
const finistere = (role: OperateurGrantApiWrite["role"]) =>
  ({ scope: "DEPARTEMENT", role, departementNumero: "29" }) as const;
const structure = (role: OperateurGrantApiWrite["role"]) =>
  ({ scope: "STRUCTURE", role, structureId: 7 }) as const;

describe("findGrantConflict", () => {
  it("accepte un droit plus fort sur une zone plus petite", () => {
    expect(
      findGrantConflict([bretagne("LECTEUR"), finistere("EDITEUR")], zones)
    ).toBeNull();
  });

  it.each([
    [
      "un département dans une région",
      [bretagne("EDITEUR"), finistere("LECTEUR")],
    ],
    [
      "une structure dans un département",
      [finistere("ADMIN"), structure("ADMIN")],
    ],
    [
      "une structure dans une région",
      [bretagne("EDITEUR"), structure("EDITEUR")],
    ],
    [
      "une région sous le national",
      [{ scope: "NATIONAL", role: "ADMIN" } as const, bretagne("EDITEUR")],
    ],
  ])("refuse %s déjà couvert par un droit égal ou supérieur", (_, grants) => {
    expect(findGrantConflict(grants, zones)).toEqual({
      index: 1,
      message: expect.stringContaining("déjà couvert"),
    });
  });

  it("refuse deux accès sur la même cible, quel que soit le rôle", () => {
    expect(
      findGrantConflict([finistere("LECTEUR"), finistere("ADMIN")], zones)
    ).toEqual({ index: 0, message: "Deux accès portent sur la même cible." });
  });
});

describe("formatGrantTargets", () => {
  it.each([
    [[], "—"],
    [[{ targetName: "" }], "Tout le territoire"],
    [
      [{ targetName: "Bretagne" }, { targetName: "PAR-0123" }],
      "Bretagne, PAR-0123",
    ],
    [
      ["Ain", "Aisne", "Allier", "Ardèche", "Ardennes"].map((targetName) => ({
        targetName,
      })),
      "Ain, Aisne, Allier, Ardèche, …",
    ],
  ])("affiche %j en « %s »", (grants, expected) => {
    expect(formatGrantTargets(grants)).toBe(expected);
  });
});

describe("formatStrongestRole", () => {
  it.each([
    [[], "—"],
    [[{ role: "LECTEUR" as const }], "Lecteur"],
    [
      [
        { role: "LECTEUR" as const },
        { role: "ADMIN" as const },
        { role: "EDITEUR" as const },
      ],
      "Admin",
    ],
  ])("affiche %j en « %s »", (grants, expected) => {
    expect(formatStrongestRole(grants)).toBe(expected);
  });
});
