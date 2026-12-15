import { describe, expect, it } from "vitest";

import { OperateurGrantApiWrite } from "@/schemas/api/operateur-user.schema";
import {
  findGrantConflict,
  formatGrantTargets,
  formatRoles,
  shouldSuggestNationalGrant,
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

describe("shouldSuggestNationalGrant", () => {
  it.each([
    ["une région", [bretagne("LECTEUR")]],
    ["un département", [finistere("ADMIN")]],
    ["une structure", [structure("EDITEUR")]],
  ])(
    "suggère le national quand %s couvre toutes les structures",
    (_, grants) => {
      expect(shouldSuggestNationalGrant(grants, [7], zones)).toBe(true);
    }
  );

  it.each([
    [
      "un accès national existe",
      [{ scope: "NATIONAL", role: "ADMIN" } as const],
      [7],
    ],
    ["une structure reste hors zone", [finistere("ADMIN")], [7, 8]],
    ["l’opérateur n’a aucune structure", [finistere("ADMIN")], []],
    ["aucun accès n’est donné", [], [7]],
  ])("ne suggère rien quand %s", (_, grants, structureIds) => {
    expect(shouldSuggestNationalGrant(grants, structureIds, zones)).toBe(false);
  });
});

describe("formatGrantTargets", () => {
  it.each([
    [[], "—"],
    [[{ scope: "NATIONAL" as const, targetName: "" }], "Tout le territoire"],
    [
      [
        { scope: "STRUCTURE" as const, targetName: "PAR-0123" },
        { scope: "REGION" as const, targetName: "Bretagne" },
      ],
      "Bretagne, PAR-0123",
    ],
    [
      [
        { scope: "STRUCTURE" as const, targetName: "PAR-0123" },
        { scope: "DEPARTEMENT" as const, targetName: "Ain" },
        { scope: "STRUCTURE" as const, targetName: "PAR-0124" },
        { scope: "REGION" as const, targetName: "Bretagne" },
        { scope: "REGION" as const, targetName: "Normandie" },
      ],
      "2 régions, Ain, 2 structures",
    ],
  ])("affiche %j en « %s »", (grants, expected) => {
    expect(formatGrantTargets(grants)).toBe(expected);
  });
});

describe("formatRoles", () => {
  it.each([
    [[], "—"],
    [[{ role: "LECTEUR" as const }], "Lecteur"],
    [
      [
        { role: "LECTEUR" as const },
        { role: "ADMIN" as const },
        { role: "LECTEUR" as const },
        { role: "EDITEUR" as const },
      ],
      "Admin, Éditeur, Lecteur",
    ],
  ])("affiche %j en « %s »", (grants, expected) => {
    expect(formatRoles(grants)).toBe(expected);
  });
});
