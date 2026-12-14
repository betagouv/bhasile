import {
  createRmuBlock,
  createRmuCell,
  FEVRIER_2025,
  JANVIER_2025,
  RMU_DEPARTEMENTS,
} from "tests/test-utils/factories/rmu.factory";
import { describe, expect, it } from "vitest";

import {
  describeRmuChanges,
  formatRmuPeriod,
  validateRmuBlocks,
} from "@/app/api/rmu-imports/rmu-import.util";
import { buildDepartementNumeroByName } from "@/utils-server/departement-name.server.util";

const numeroByName = buildDepartementNumeroByName(RMU_DEPARTEMENTS);

describe("validateRmuBlocks", () => {
  it("regroupe les cases par mois et laisse à null les catégories vides", () => {
    // GIVEN
    const block = createRmuBlock({
      cells: [
        createRmuCell({ categorie: "referesEngages", value: 3 }),
        createRmuCell({ categorie: "referesExecutes", value: "1" }),
        createRmuCell({ date: FEVRIER_2025, value: 0 }),
      ],
    });

    // WHEN
    const { rmus, errors } = validateRmuBlocks([block], numeroByName);

    // THEN
    expect(errors).toEqual([]);
    expect(rmus).toEqual([
      {
        departementNumero: "02",
        date: JANVIER_2025,
        deboutesSansMesureAdministrative: null,
        misesEnDemeure: null,
        referesEngages: 3,
        referesExecutes: 1,
      },
      {
        departementNumero: "02",
        date: FEVRIER_2025,
        deboutesSansMesureAdministrative: null,
        misesEnDemeure: null,
        referesEngages: 0,
        referesExecutes: null,
      },
    ]);
  });

  it("corrige les fautes connues dans le nom du département", () => {
    // GIVEN
    const block = createRmuBlock({ name: "Seine-St-Denis" });

    // WHEN
    const { rmus, departements } = validateRmuBlocks([block], numeroByName);

    // THEN
    expect(rmus[0].departementNumero).toBe("93");
    expect(departements).toEqual(["Seine-Saint-Denis"]);
  });

  it("liste toutes les anomalies d'un bloc invalide sans préparer de relevé", () => {
    // GIVEN
    const block = createRmuBlock({
      name: "Atlantide",
      cells: [
        createRmuCell({ value: "NC" }),
        createRmuCell({ date: FEVRIER_2025, value: 2.5 }),
        createRmuCell({ categorie: "misesEnDemeure", value: -3 }),
        createRmuCell({ categorie: "referesExecutes", value: "#DIV/0!" }),
      ],
      unknownLabels: ["Nombre de référés mesures utiles exécuté"],
    });

    // WHEN
    const { rmus, errors } = validateRmuBlocks([block], numeroByName);

    // THEN
    expect(rmus).toEqual([]);
    expect(errors).toEqual([
      {
        key: "Atlantide",
        issues: [
          "département « Atlantide » inconnu",
          "ligne inconnue : « Nombre de référés mesures utiles exécuté »",
          "Nombre de référés mesures utiles engagés en janvier 2025 : « NC » n’est pas un entier positif ou nul",
          "Nombre de référés mesures utiles engagés en février 2025 : « 2.5 » n’est pas un entier positif ou nul",
          "Nombre de mises en demeure du préfet de quitter les lieux en janvier 2025 : « -3 » n’est pas un entier positif ou nul",
          "Nombre de référés mesures utiles exécutés en janvier 2025 : « #DIV/0! » n’est pas un entier positif ou nul",
        ],
      },
    ]);
  });

  it("rejette un département présent deux fois dans le fichier", () => {
    // GIVEN
    const blocks = [createRmuBlock(), createRmuBlock()];

    // WHEN
    const { rmus, errors } = validateRmuBlocks(blocks, numeroByName);

    // THEN
    expect(rmus).toHaveLength(1);
    expect(errors).toEqual([
      {
        key: "Aisne",
        issues: ["département présent plusieurs fois dans le fichier"],
      },
    ]);
  });

  it("signale le doublon même quand le premier bloc du département est en erreur", () => {
    // GIVEN
    const blocks = [
      createRmuBlock({ cells: [createRmuCell({ value: "NC" })] }),
      createRmuBlock(),
    ];

    // WHEN
    const { errors } = validateRmuBlocks(blocks, numeroByName);

    // THEN
    expect(errors.map(({ issues }) => issues)).toEqual([
      [
        "Nombre de référés mesures utiles engagés en janvier 2025 : « NC » n’est pas un entier positif ou nul",
      ],
      ["département présent plusieurs fois dans le fichier"],
    ]);
  });
});

describe("describeRmuChanges", () => {
  it("décrit la période, les départements, les créations et les mises à jour", () => {
    // GIVEN
    const rmus = [
      { departementNumero: "02", date: JANVIER_2025 },
      { departementNumero: "02", date: FEVRIER_2025 },
      { departementNumero: "59", date: FEVRIER_2025 },
    ].map((rmu) => ({
      ...rmu,
      deboutesSansMesureAdministrative: null,
      misesEnDemeure: null,
      referesEngages: 1,
      referesExecutes: null,
    }));

    // WHEN
    const changes = describeRmuChanges({
      rmus,
      departements: ["Aisne", "Nord"],
      existingRmus: [{ departementNumero: "02", date: JANVIER_2025 }],
    });

    // THEN
    expect(changes).toEqual([
      "Mois couverts : de janvier 2025 à février 2025",
      "Départements : Aisne, Nord",
      "2 relevés mensuels créés",
      "1 relevé mensuel mis à jour",
    ]);
  });
});

describe("formatRmuPeriod", () => {
  it("nomme le seul mois quand la période n'en couvre qu'un", () => {
    expect(formatRmuPeriod({ first: JANVIER_2025, last: JANVIER_2025 })).toBe(
      "janvier 2025"
    );
  });
});
