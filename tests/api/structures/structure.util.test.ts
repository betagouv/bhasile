import {
  createDepartementalAgent,
  createNationalAgent,
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FINALISATION_FORM_SLUG } from "@/app/api/forms/form.constants";
import { resolveCurrentVersion } from "@/app/api/structure-versions/structure-version.util";
import {
  StructureDbList,
  StructureListLight,
  StructureListLightVersion,
} from "@/app/api/structures/structure.db.type";
import {
  buildCommunePoints,
  computeStructureListRow,
  filterStructureRows,
  getDatesConvention,
  getDatesPeriodeAutorisation,
  getFermetureHistory,
  getReadableAdresses,
  getReadableNotes,
  hideAgentOnlyFields,
  isBornFromCreation,
  isStructureClosed,
  isStructureFinalised,
  isStructureFinalisedAndOpen,
  resolveCpomLinkedStructure,
  sortStructureRows,
  StructureListComputedRow,
} from "@/app/api/structures/structure.util";
import { AccessRole } from "@/generated/prisma/client";
import { defineAbilityFor } from "@/lib/casl/rules";
import { StructureApiRead } from "@/schemas/api/structure.schema";
import { Repartition } from "@/types/adresse.type";
import { StructureType } from "@/types/structure.type";
import { SearchProps } from "@/types/structure-list.type";
import { StructureVersionTransformationType } from "@/types/transformation.type";
import { parseFilters } from "@/utils/filters.util";

type ActeAdministratifStub = {
  id?: number;
  parentId?: number | null;
  category?: "CONVENTION" | "ARRETE_AUTORISATION" | "AUTRE";
  startDate?: Date | null;
  endDate?: Date | null;
};

const createStructure = (
  actesAdministratifs: ActeAdministratifStub[]
): StructureDbList =>
  ({
    actesAdministratifs,
  }) as unknown as StructureDbList;

describe("dates de structure issues des actes administratifs", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("retourne les dates de convention et d'autorisation via les wrappers dédiés", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T00:00:00.000Z"));
    const structure = createStructure([
      {
        id: 201,
        category: "CONVENTION",
        startDate: new Date("2025-01-01T00:00:00.000Z"),
        endDate: new Date("2026-02-01T00:00:00.000Z"),
      },
      {
        id: 202,
        category: "ARRETE_AUTORISATION",
        startDate: new Date("2024-01-01T00:00:00.000Z"),
        endDate: new Date("2027-01-01T00:00:00.000Z"),
      },
    ]);

    expect(getDatesConvention(structure)).toEqual([
      new Date("2025-01-01T00:00:00.000Z"),
      new Date("2026-02-01T00:00:00.000Z"),
    ]);
    expect(getDatesPeriodeAutorisation(structure)).toEqual([
      new Date("2024-01-01T00:00:00.000Z"),
      new Date("2027-01-01T00:00:00.000Z"),
    ]);
  });
});

const buildVersion = (
  overrides: Partial<StructureListLightVersion> = {}
): StructureListLightVersion =>
  ({
    id: 10,
    effectiveDate: new Date("2024-01-01T00:00:00.000Z"),
    structureVersionTransformationId: null,
    type: StructureType.CADA,
    nom: "Centre",
    departementAdministratif: "75",
    communeAdministrative: "Paris",
    codePostalAdministratif: "75001",
    latitude: null,
    longitude: null,
    structureVersionTransformation: null,
    adresses: [{ repartition: Repartition.COLLECTIF }],
    structureTypologies: [{ year: 2024, placesAutorisees: 30 }],
    dnaStructures: [{ dna: { code: "DNA-1" } }],
    structureFinesses: [{ finess: { code: "FIN-1" } }],
    ...overrides,
  }) as unknown as StructureListLightVersion;

const buildLightStructure = (
  overrides: Partial<StructureListLight> = {},
  version: StructureListLightVersion = buildVersion()
): StructureListLight =>
  ({
    id: 1,
    codeBhasile: "A-001",
    operateur: { name: "Operateur Alpha" },
    forms: [],
    actesAdministratifs: [],
    structureTypologies: [],
    fermetureDate: null,
    structureVersions: [version],
    ...overrides,
  }) as unknown as StructureListLight;

const fermetureDate = new Date("2025-03-10T00:00:00.000Z");

const fermetureVersion = (overrides: Partial<StructureListLightVersion> = {}) =>
  buildVersion({
    id: 20,
    effectiveDate: fermetureDate,
    structureVersionTransformationId: 7,
    structureVersionTransformation: {
      type: StructureVersionTransformationType.FERMETURE,
      motif: "Fin de prise en charge",
      transformation: { form: { status: true } },
    } as unknown as StructureListLightVersion["structureVersionTransformation"],
    ...overrides,
  });

const now = new Date("2026-06-24T00:00:00.000Z");

describe("computeStructureListRow", () => {
  it("retourne null quand aucune version courante n'est résolue", () => {
    expect(computeStructureListRow(buildLightStructure(), undefined, now)).toBe(
      null
    );
  });

  it("déduit le bâti MIXTE, les dernières places et les valeurs de recherche", () => {
    const version = buildVersion({
      adresses: [
        { repartition: Repartition.COLLECTIF },
        { repartition: Repartition.DIFFUS },
      ] as unknown as StructureListLightVersion["adresses"],
      placesAutorisees: 42,
    });
    const row = computeStructureListRow(
      buildLightStructure({}, version),
      version,
      now
    );

    expect(row?.bati).toBe(Repartition.MIXTE);
    expect(row?.placesAutorisees).toBe(42);
    expect(row?.searchValues).toEqual(
      expect.arrayContaining(["A-001", "Operateur Alpha", "DNA-1", "FIN-1"])
    );
  });

  it("rend cherchables les communes des adresses d'hébergement et garde nom et adresses sur la ligne", () => {
    const version = buildVersion();
    const adresses = [
      {
        commune: "Saint-Lô",
        placesAutorisees: 4,
        communeLatitude: 49.1138,
        communeLongitude: -1.0801,
        communeGeocodee: "Saint-Lô",
      },
    ];

    const row = computeStructureListRow(
      buildLightStructure({}, version),
      version,
      now,
      adresses
    );

    expect(row?.searchValues).toContain("Saint-Lô");
    expect(row?.nom).toBe("Centre");
    expect(row?.adresses).toEqual(adresses);
  });

  it("considère les adresses stockées en MIXTE (ou tout mélange) comme bâti MIXTE", () => {
    const allMixte = buildVersion({
      adresses: [
        { repartition: Repartition.MIXTE },
      ] as unknown as StructureListLightVersion["adresses"],
    });
    expect(
      computeStructureListRow(buildLightStructure({}, allMixte), allMixte, now)
        ?.bati
    ).toBe(Repartition.MIXTE);

    const collectifPlusMixte = buildVersion({
      adresses: [
        { repartition: Repartition.COLLECTIF },
        { repartition: Repartition.MIXTE },
      ] as unknown as StructureListLightVersion["adresses"],
    });
    expect(
      computeStructureListRow(
        buildLightStructure({}, collectifPlusMixte),
        collectifPlusMixte,
        now
      )?.bati
    ).toBe(Repartition.MIXTE);
  });

  it("calcule finConvention depuis l'acte de convention courant, pas depuis un scalaire", () => {
    const structure = buildLightStructure({
      actesAdministratifs: [
        {
          id: 1,
          category: "CONVENTION",
          parentId: null,
          startDate: new Date("2024-01-01T00:00:00.000Z"),
          endDate: new Date("2027-12-31T00:00:00.000Z"),
        },
      ],
    } as unknown as Partial<StructureListLight>);

    const row = computeStructureListRow(structure, buildVersion(), now);

    expect(row?.finConvention).toEqual(new Date("2027-12-31T00:00:00.000Z"));
  });

  it("n'expose aucune place pour une version qui n'en porte pas (fermeture)", () => {
    const version = buildVersion({ placesAutorisees: null });
    const row = computeStructureListRow(
      buildLightStructure({}, version),
      version,
      now
    );

    expect(row?.placesAutorisees).toBe(null);
  });

  it("marque une fermeture finalisée comme fermée avec sa date et son motif", () => {
    // GIVEN
    const version = fermetureVersion();

    // WHEN
    const row = computeStructureListRow(
      buildLightStructure({ fermetureDate }, version),
      version,
      now
    );

    // THEN
    expect(row?.isClosed).toBe(true);
    expect(row?.fermetureDate).toEqual(fermetureDate);
    expect(row?.fermetureMotif).toBe("Fin de prise en charge");
  });

  it("laisse une version courante non-fermeture ouverte avec date et motif null", () => {
    // GIVEN
    const version = buildVersion();

    // WHEN
    const row = computeStructureListRow(
      buildLightStructure({}, version),
      version,
      now
    );

    // THEN
    expect(row?.isClosed).toBe(false);
    expect(row?.fermetureDate).toBe(null);
    expect(row?.fermetureMotif).toBe(null);
  });

  it("reste fermée quand la fermeture est la dernière version valide", () => {
    // GIVEN
    const versions = [buildVersion(), fermetureVersion()];
    const structure = buildLightStructure({
      fermetureDate,
      structureVersions: versions,
    });

    // WHEN
    const current = resolveCurrentVersion(structure.structureVersions, now);

    // THEN
    expect(computeStructureListRow(structure, current, now)?.isClosed).toBe(
      true
    );
  });

  // Aucun chemin applicatif ne remet fermetureDate à null : une fermeture est définitive.
  it("reste fermée même quand une version valide ultérieure existe", () => {
    // GIVEN
    const laterVersion = buildVersion({
      id: 30,
      effectiveDate: new Date("2025-09-01T00:00:00.000Z"),
      structureVersionTransformationId: null,
      structureVersionTransformation: null,
    });
    const versions = [fermetureVersion(), laterVersion];
    const structure = buildLightStructure({
      fermetureDate,
      structureVersions: versions,
    });

    // WHEN
    const current = resolveCurrentVersion(structure.structureVersions, now);

    // THEN
    expect(computeStructureListRow(structure, current, now)?.isClosed).toBe(
      true
    );
  });

  it("n’emprunte pas le motif d’une transformation qui n’est pas la fermeture", () => {
    // GIVEN
    const extensionVersion = buildVersion({
      id: 30,
      effectiveDate: new Date("2025-09-01T00:00:00.000Z"),
      structureVersionTransformationId: 9,
      structureVersionTransformation: {
        type: StructureVersionTransformationType.EXTENSION,
        motif: "Ajout de places",
        transformation: { form: { status: true } },
      } as unknown as StructureListLightVersion["structureVersionTransformation"],
    });
    const structure = buildLightStructure({
      fermetureDate,
      structureVersions: [fermetureVersion(), extensionVersion],
    });

    // WHEN
    const current = resolveCurrentVersion(structure.structureVersions, now);
    const row = computeStructureListRow(structure, current, now);

    // THEN
    expect(row?.isClosed).toBe(true);
    expect(row?.fermetureMotif).toBe(null);
  });
});

describe("isBornFromCreation", () => {
  const creationVersion = (
    overrides: Partial<StructureListLightVersion> = {}
  ) =>
    buildVersion({
      structureVersionTransformationId: 5,
      structureVersionTransformation: {
        type: StructureVersionTransformationType.CREATION,
        transformation: { form: { status: true } },
      } as unknown as StructureListLightVersion["structureVersionTransformation"],
      ...overrides,
    });

  it("est vrai pour une CREATION validée prenant effet dans le passé", () => {
    expect(isBornFromCreation([creationVersion()], now)).toBe(true);
  });

  it("est faux quand le formulaire de création n'est pas validé", () => {
    const version = creationVersion({
      structureVersionTransformation: {
        type: StructureVersionTransformationType.CREATION,
        transformation: { form: { status: false } },
      } as unknown as StructureListLightVersion["structureVersionTransformation"],
    });
    expect(isBornFromCreation([version], now)).toBe(false);
  });

  it("est faux quand la création prend effet dans le futur", () => {
    const version = creationVersion({
      effectiveDate: new Date("2099-01-01T00:00:00.000Z"),
    });
    expect(isBornFromCreation([version], now)).toBe(false);
  });
});

describe("isStructureFinalised", () => {
  const finalisationForm = (status: boolean) => ({
    status,
    formDefinition: { slug: FINALISATION_FORM_SLUG },
  });

  const creationVersion = (formStatus = true) =>
    buildVersion({
      structureVersionTransformationId: 5,
      structureVersionTransformation: {
        type: StructureVersionTransformationType.CREATION,
        transformation: { form: { status: formStatus } },
      } as unknown as StructureListLightVersion["structureVersionTransformation"],
    });

  it("est vrai quand le formulaire de finalisation est validé", () => {
    expect(
      isStructureFinalised(
        { forms: [finalisationForm(true)], structureVersions: [] },
        now
      )
    ).toBe(true);
  });

  it("est vrai pour une structure née d'une création, sans formulaire de finalisation", () => {
    expect(
      isStructureFinalised(
        { forms: [], structureVersions: [creationVersion()] },
        now
      )
    ).toBe(true);
  });

  it("est faux quand le formulaire existe sans être validé et qu'aucune création n'a eu lieu", () => {
    expect(
      isStructureFinalised(
        { forms: [finalisationForm(false)], structureVersions: [] },
        now
      )
    ).toBe(false);
  });

  it("ignore un formulaire validé qui n'est pas celui de finalisation", () => {
    expect(
      isStructureFinalised(
        {
          forms: [
            { status: true, formDefinition: { slug: "actualisation-2026" } },
          ],
          structureVersions: [],
        },
        now
      )
    ).toBe(false);
  });

  it("est faux quand la transformation de création n'est pas validée", () => {
    expect(
      isStructureFinalised(
        { forms: [], structureVersions: [creationVersion(false)] },
        now
      )
    ).toBe(false);
  });
});

describe("isStructureClosed", () => {
  it("est faux sans date de fermeture", () => {
    expect(isStructureClosed({ fermetureDate: null }, now)).toBe(false);
  });

  it("est vrai quand la fermeture a pris effet la veille", () => {
    expect(
      isStructureClosed(
        { fermetureDate: new Date("2026-06-23T00:00:00.000Z") },
        now
      )
    ).toBe(true);
  });

  it("est vrai le jour même de la prise d'effet", () => {
    expect(
      isStructureClosed(
        { fermetureDate: new Date("2026-06-24T00:00:00.000Z") },
        now
      )
    ).toBe(true);
  });

  // La date stockée est celle de l'effet, pas celle de la validation.
  it("est faux quand la fermeture ne prend effet que le lendemain", () => {
    expect(
      isStructureClosed(
        { fermetureDate: new Date("2026-06-25T00:00:00.000Z") },
        now
      )
    ).toBe(false);
  });
});

describe("isStructureFinalisedAndOpen", () => {
  const finalisedStructure = (fermetureDate: Date | null) => ({
    forms: [{ status: true, formDefinition: { slug: FINALISATION_FORM_SLUG } }],
    structureVersions: [],
    fermetureDate,
  });

  it("est vrai pour une structure finalisée et non fermée", () => {
    expect(isStructureFinalisedAndOpen(finalisedStructure(null), now)).toBe(
      true
    );
  });

  it("est faux pour une structure finalisée dont la fermeture a pris effet", () => {
    expect(
      isStructureFinalisedAndOpen(
        finalisedStructure(new Date("2026-06-23T00:00:00.000Z")),
        now
      )
    ).toBe(false);
  });

  it("est vrai pour une structure finalisée dont la fermeture ne prend effet que plus tard", () => {
    expect(
      isStructureFinalisedAndOpen(
        finalisedStructure(new Date("2026-06-25T00:00:00.000Z")),
        now
      )
    ).toBe(true);
  });

  it("est faux pour une structure non finalisée, même ouverte", () => {
    expect(
      isStructureFinalisedAndOpen(
        { forms: [], structureVersions: [], fermetureDate: null },
        now
      )
    ).toBe(false);
  });
});

const buildRow = (
  overrides: Partial<StructureListComputedRow> = {}
): StructureListComputedRow => ({
  id: 1,
  codeBhasile: "A-001",
  currentVersionId: 10,
  operateurLabel: "Opérateur",
  bornFromCreation: false,
  hasForm: true,
  isFinalised: false,
  type: StructureType.CADA,
  operateurId: 1,
  operateurName: "Operateur Alpha",
  attachedDepartement: "75",
  departementAdministratif: "75",
  communeAdministrative: "Paris",
  bati: Repartition.COLLECTIF,
  placesAutorisees: 10,
  finConvention: null,
  latitude: null,
  longitude: null,
  searchValues: ["A-001"],
  isClosed: false,
  fermetureDate: null,
  fermetureMotif: null,
  nom: "Centre",
  adresses: [],
  ...overrides,
});

const emptyFilters: SearchProps = {
  search: null,
  page: null,
  types: null,
  departements: null,
  operateurs: null,
  user: undefined,
};

const filterRows = (
  rows: StructureListComputedRow[],
  filters: SearchProps,
  options: { includeNonVisible: boolean }
): StructureListComputedRow[] =>
  filterStructureRows(rows, filters, parseFilters(filters), options);

describe("filterStructureRows", () => {
  it("masque les lignes non visibles sauf si includeNonVisible est activé", () => {
    const hidden = buildRow({ hasForm: false, bornFromCreation: false });

    expect(
      filterRows([hidden], emptyFilters, { includeNonVisible: false })
    ).toHaveLength(0);
    expect(
      filterRows([hidden], emptyFilters, { includeNonVisible: true })
    ).toHaveLength(1);
  });

  it("filtre la recherche sans tenir compte des accents", () => {
    const row = buildRow({ searchValues: ["Créteil"] });

    expect(
      filterRows(
        [row],
        { ...emptyFilters, search: "creteil" },
        { includeNonVisible: false }
      )
    ).toHaveLength(1);
  });

  it("filtre sur la zone de rattachement, l'opérateur, les types et le nom d'opérateur", () => {
    const rows = [
      buildRow({
        id: 1,
        type: StructureType.CADA,
        attachedDepartement: "75",
        departementAdministratif: null,
        operateurId: 1,
        operateurName: "Operateur Alpha",
      }),
      buildRow({
        id: 2,
        type: StructureType.HUDA,
        attachedDepartement: "92",
        operateurId: 2,
        operateurName: "Operateur Beta",
      }),
    ];
    const filterIds = (filters: Partial<SearchProps>) =>
      filterRows(
        rows,
        { ...emptyFilters, ...filters },
        { includeNonVisible: false }
      ).map((row) => row.id);

    expect(filterIds({ departements: "75" })).toEqual([1]);
    expect(filterIds({ types: "HUDA", operateurs: "2" })).toEqual([2]);
    expect(filterIds({ operateurName: "Operateur Beta" })).toEqual([2]);
  });

  it("restreint aux lignes finalisées quand c'est demandé", () => {
    const rows = [
      buildRow({ id: 1, isFinalised: true }),
      buildRow({ id: 2, isFinalised: false }),
    ];

    expect(
      filterRows(
        rows,
        { ...emptyFilters, isFinalised: true },
        { includeNonVisible: false }
      )
    ).toHaveLength(1);
  });

  it("ne garde que les lignes fermées quand isClosed vaut true", () => {
    // GIVEN
    const rows = [
      buildRow({ id: 1, isClosed: false }),
      buildRow({ id: 2, isClosed: true }),
    ];

    // WHEN
    const filtered = filterRows(
      rows,
      { ...emptyFilters, isClosed: true },
      { includeNonVisible: false }
    );

    // THEN
    expect(filtered.map((row) => row.id)).toEqual([2]);
  });

  it("ne garde que les lignes ouvertes quand isClosed vaut false ou absent", () => {
    // GIVEN
    const rows = [
      buildRow({ id: 1, isClosed: false }),
      buildRow({ id: 2, isClosed: true }),
    ];

    // WHEN / THEN
    expect(
      filterRows(
        rows,
        { ...emptyFilters, isClosed: false },
        { includeNonVisible: false }
      ).map((row) => row.id)
    ).toEqual([1]);
    expect(
      filterRows(rows, emptyFilters, {
        includeNonVisible: false,
      }).map((row) => row.id)
    ).toEqual([1]);
  });
});

describe("sortStructureRows", () => {
  it("trie les types enum par ordre alphabétique (et non plus par ordre de déclaration)", () => {
    const rows = [
      buildRow({ id: 1, codeBhasile: "A", type: StructureType.HUDA }),
      buildRow({ id: 2, codeBhasile: "B", type: StructureType.CADA }),
      buildRow({ id: 3, codeBhasile: "C", type: StructureType.CAES }),
    ];

    const sorted = sortStructureRows(rows, "type", "asc");

    expect(sorted.map((row) => row.type)).toEqual([
      StructureType.CADA,
      StructureType.CAES,
      StructureType.HUDA,
    ]);
  });

  it("place les valeurs nulles en dernier en asc et en premier en desc", () => {
    const rows = [
      buildRow({ id: 1, codeBhasile: "A", placesAutorisees: 10 }),
      buildRow({ id: 2, codeBhasile: "B", placesAutorisees: null }),
      buildRow({ id: 3, codeBhasile: "C", placesAutorisees: 5 }),
    ];

    expect(
      sortStructureRows(rows, "placesAutorisees", "asc").map(
        (row) => row.placesAutorisees
      )
    ).toEqual([5, 10, null]);
    expect(
      sortStructureRows(rows, "placesAutorisees", "desc").map(
        (row) => row.placesAutorisees
      )
    ).toEqual([null, 10, 5]);
  });

  it("départage les égalités sur codeBhasile puis id", () => {
    const rows = [
      buildRow({ id: 2, codeBhasile: "B", departementAdministratif: "75" }),
      buildRow({ id: 1, codeBhasile: "A", departementAdministratif: "75" }),
    ];

    expect(
      sortStructureRows(rows, "departementAdministratif", "asc").map(
        (row) => row.codeBhasile
      )
    ).toEqual(["A", "B"]);
  });
});

describe("getFermetureHistory", () => {
  it("construit un unique évènement FERMETURE pour une ligne fermée", () => {
    // GIVEN
    const row = buildRow({
      isClosed: true,
      fermetureDate: new Date("2025-03-10T00:00:00.000Z"),
      fermetureMotif: "Fin de prise en charge",
    });

    // WHEN
    const history = getFermetureHistory(row);

    // THEN
    expect(history).toEqual([
      {
        kind: "FERMETURE",
        date: "2025-03-10T00:00:00.000Z",
        motif: "Fin de prise en charge",
        targets: [],
      },
    ]);
  });

  it("ne retourne aucun évènement pour une ligne ouverte", () => {
    // GIVEN
    const row = buildRow({ isClosed: false });

    // WHEN / THEN
    expect(getFermetureHistory(row)).toEqual([]);
  });
});

describe("resolveCpomLinkedStructure", () => {
  const now = new Date("2026-06-01T00:00:00.000Z");
  const operateurAbility = defineAbilityFor(
    createSessionUser({
      operateurId: 1,
      isAgent: false,
      grants: [
        createSessionGrant({
          role: AccessRole.LECTEUR,
          departementNumeros: ["92"],
        }),
      ],
    })
  );

  const finalisationForm = (status: boolean) => ({
    status,
    formDefinition: { slug: FINALISATION_FORM_SLUG },
  });

  const linkedStructure = (
    overrides: Partial<
      Parameters<typeof resolveCpomLinkedStructure>[0]["structure"]
    > = {}
  ) =>
    ({
      id: 1,
      cpomId: 7,
      structureId: 10,
      dateStart: null,
      dateEnd: null,
      structure: {
        id: 10,
        codeBhasile: "BHA-10",
        type: StructureType.CADA,
        departementAdministratif: "92",
        fermetureDate: null,
        operateurId: 1,
        operateur: { name: "Opérateur 1" },
        forms: [finalisationForm(true)],
        structureVersions: [
          {
            id: 100,
            effectiveDate: new Date("2020-01-01T00:00:00.000Z"),
            structureVersionTransformationId: null,
            structureVersionTransformation: null,
            communeAdministrative: "Nanterre",
          },
        ],
        ...overrides,
      },
    }) as unknown as Parameters<typeof resolveCpomLinkedStructure>[0];

  const resolveStructure = (
    overrides: Parameters<typeof linkedStructure>[0] = {},
    ability: Parameters<typeof resolveCpomLinkedStructure>[1] = operateurAbility
  ) =>
    resolveCpomLinkedStructure(linkedStructure(overrides), ability, now)
      .structure;

  it("expose la commune courante, le statut et les droits sans les données brutes", () => {
    expect(resolveStructure()).toEqual({
      id: 10,
      codeBhasile: "BHA-10",
      type: StructureType.CADA,
      departementAdministratif: "92",
      operateur: { name: "Opérateur 1" },
      communeAdministrative: "Nanterre",
      isFinalised: true,
      isClosed: false,
      isVisible: true,
      canRead: true,
      canUpdate: false,
    });
  });

  it("marque visible et non finalisée une structure au formulaire de finalisation en cours", () => {
    expect(
      resolveStructure({ forms: [finalisationForm(false)] })
    ).toMatchObject({ isFinalised: false, isVisible: true });
  });

  it("marque non visible une structure sans formulaire ni création", () => {
    expect(resolveStructure({ forms: [] })).toMatchObject({
      isFinalised: false,
      isVisible: false,
    });
  });

  it("marque finalisée et visible une structure née d'une création, sans formulaire", () => {
    expect(
      resolveStructure({
        forms: [],
        structureVersions: [
          {
            id: 100,
            effectiveDate: new Date("2020-01-01T00:00:00.000Z"),
            structureVersionTransformationId: 5,
            structureVersionTransformation: {
              type: StructureVersionTransformationType.CREATION,
              transformation: { form: { status: true } },
            },
            communeAdministrative: "Nanterre",
          },
        ],
      } as Parameters<typeof linkedStructure>[0])
    ).toMatchObject({ isFinalised: true, isVisible: true });
  });

  it("marque fermée une structure dont la fermeture est passée", () => {
    expect(
      resolveStructure({ fermetureDate: new Date("2025-01-01T00:00:00.000Z") })
    ).toMatchObject({ isClosed: true });
  });

  it("refuse la lecture d'une structure hors de la zone de lecture", () => {
    expect(resolveStructure({ departementAdministratif: "75" })).toMatchObject({
      canRead: false,
      canUpdate: false,
    });
  });

  it("autorise la modification à un agent éditeur du département", () => {
    expect(
      resolveStructure({}, defineAbilityFor(createDepartementalAgent(["92"])))
    ).toMatchObject({ canRead: true, canUpdate: true });
  });

  it("refuse tout droit sans ability", () => {
    expect(
      resolveCpomLinkedStructure(linkedStructure(), undefined, now).structure
    ).toMatchObject({ canRead: false, canUpdate: false });
  });
});

describe("getReadableNotes", () => {
  const structureParis = {
    departementAdministratif: "75",
    notes: "Note 1",
  } as StructureApiRead;

  it("renvoie les notes à un agent qui peut éditer la structure de son département", () => {
    const agentParis = createDepartementalAgent(["75"]);

    expect(getReadableNotes(structureParis, agentParis)).toBe("Note 1");
  });

  it("renvoie les notes à un agent NATIONAL", () => {
    const agentNational = createNationalAgent();

    expect(getReadableNotes(structureParis, agentNational)).toBe("Note 1");
  });

  it("masque les notes à un agent d'un autre département", () => {
    const agentRhone = createDepartementalAgent(["69"]);

    expect(getReadableNotes(structureParis, agentRhone)).toBeNull();
  });

  it("masque les notes à un utilisateur non authentifié", () => {
    expect(getReadableNotes(structureParis, undefined)).toBeNull();
  });
});

describe("getReadableAdresses", () => {
  const buildStructure = (adresse: Record<string, unknown>): StructureApiRead =>
    ({
      departementAdministratif: "75",
      adresses: [adresse],
    }) as unknown as StructureApiRead;

  const adresseComplete = {
    id: 1,
    adresse: "12 rue Secrète",
    codePostal: "75011",
    commune: "Paris",
    adresseComplete: "12 rue Secrète, 75011 Paris",
  };

  const agentParis = createDepartementalAgent(["75"]);

  const agentRhone = createDepartementalAgent(["69"]);

  it("renvoie l'adresse exacte à un agent qui peut éditer la structure", () => {
    const structure = buildStructure(adresseComplete);

    expect(getReadableAdresses(structure, agentParis)).toEqual([
      adresseComplete,
    ]);
  });

  it("masque la rue mais conserve code postal et commune pour un agent d'un autre département", () => {
    const structure = buildStructure(adresseComplete);

    expect(getReadableAdresses(structure, agentRhone)).toEqual([
      { ...adresseComplete, adresse: "", adresseComplete: "75011 Paris" },
    ]);
  });

  it("masque la rue pour un utilisateur non authentifié", () => {
    const structure = buildStructure(adresseComplete);

    expect(getReadableAdresses(structure, undefined)).toEqual([
      { ...adresseComplete, adresse: "", adresseComplete: "75011 Paris" },
    ]);
  });

  it("ignore les composantes vides en reconstruisant l'adresse masquée", () => {
    const structure = buildStructure({
      id: 2,
      adresse: "3 impasse Cachée",
      codePostal: "69001",
      commune: null,
      adresseComplete: "3 impasse Cachée, 69001",
    });

    expect(getReadableAdresses(structure, agentRhone)).toEqual([
      {
        id: 2,
        adresse: "",
        codePostal: "69001",
        commune: null,
        adresseComplete: "69001",
      },
    ]);
  });
});

describe("buildCommunePoints", () => {
  const saintLo = (placesAutorisees: number | null, commune = "Saint-Lô") => ({
    commune,
    placesAutorisees,
    communeLatitude: 49.1138,
    communeLongitude: -1.0801,
    communeGeocodee: "Saint-Lô",
  });
  const granville = (placesAutorisees: number) => ({
    commune: "Granville",
    placesAutorisees,
    communeLatitude: 48.8307,
    communeLongitude: -1.574,
    communeGeocodee: "Granville",
  });

  it("additionne les places par commune, quelle que soit l'écriture saisie, et trie ses structures par places", () => {
    const { communes, totalPlaces } = buildCommunePoints([
      buildRow({ id: 1, nom: "Les Tulipes", adresses: [saintLo(1)] }),
      buildRow({
        id: 2,
        nom: "Les Mimosas",
        adresses: [saintLo(1), saintLo(1, "ST LO")],
      }),
    ]);

    expect(communes).toHaveLength(1);
    expect(communes[0]).toMatchObject({
      nom: "Saint-Lô",
      latitude: 49.1138,
      longitude: -1.0801,
      places: 3,
    });
    expect(
      communes[0].structures.map(({ id, places }) => ({ id, places }))
    ).toEqual([
      { id: 2, places: 2 },
      { id: 1, places: 1 },
    ]);
    expect(totalPlaces).toBe(3);
  });

  it("place une même structure dans chaque commune où elle a des places", () => {
    const { communes } = buildCommunePoints([
      buildRow({ id: 1, adresses: [saintLo(2), granville(5)] }),
    ]);

    expect(
      communes
        .map(({ nom, places }) => ({ nom, places }))
        .sort((first, second) => first.nom.localeCompare(second.nom))
    ).toEqual([
      { nom: "Granville", places: 5 },
      { nom: "Saint-Lô", places: 2 },
    ]);
  });

  it("ignore les adresses sans places ou non localisées, et compte structures non représentées et places non localisées", () => {
    const nonLocalisee = {
      ...saintLo(3),
      communeLatitude: null,
      communeLongitude: null,
    };

    const { communes, nonLocalisedPlaces, nonRepresentedStructuresCount } =
      buildCommunePoints([
        buildRow({ id: 1, adresses: [saintLo(null), saintLo(0)] }),
        buildRow({ id: 2, adresses: [nonLocalisee] }),
        buildRow({ id: 3, adresses: [] }),
        buildRow({ id: 4, adresses: [nonLocalisee, granville(2)] }),
      ]);

    expect(communes.map(({ nom, places }) => ({ nom, places }))).toEqual([
      { nom: "Granville", places: 2 },
    ]);
    expect(nonRepresentedStructuresCount).toBe(3);
    expect(nonLocalisedPlaces).toBe(6);
  });
});

describe("hideAgentOnlyFields", () => {
  it("masque les commentaires des budgets, de la structure comme de ses CPOM, et garde le reste de la fiche", () => {
    const structure = {
      id: 1,
      nom: "Centre",
      budgets: [{ year: 2025, commentaire: "commentaire interne" }],
      controles: [{ id: 1 }],
      cpomStructures: [
        {
          id: 1,
          cpom: {
            id: 7,
            budgets: [{ year: 2025, commentaire: "commentaire CPOM" }],
          },
        },
      ],
    } as unknown as StructureApiRead;

    expect(hideAgentOnlyFields(structure)).toEqual({
      id: 1,
      nom: "Centre",
      budgets: [{ year: 2025, commentaire: null }],
      controles: [{ id: 1 }],
      cpomStructures: [
        {
          id: 1,
          cpom: { id: 7, budgets: [{ year: 2025, commentaire: null }] },
        },
      ],
    });
  });
});
