import { randomUUID } from "node:crypto";

import {
  createNationalAgent,
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { afterAll, describe, expect, it } from "vitest";

import { FINALISATION_FORM_SLUG } from "@/app/api/forms/form.constants";
import { updateOne } from "@/app/api/structures/structure.repository";
import {
  getFullStructure,
  getFullStructures,
  getStructureScope,
} from "@/app/api/structures/structure.service";
import { DomainError } from "@/app/utils/domain-error.util";
import prisma from "@/lib/prisma";
import { FormApiType } from "@/schemas/api/form.schema";
import { Repartition } from "@/types/adresse.type";
import { ControleType } from "@/types/controle.type";
import { StepStatus } from "@/types/form.type";
import { PublicType, StructureType } from "@/types/structure.type";
import { SearchProps } from "@/types/structure-list.type";

import { createReferentialDna } from "../../test-utils/referential-dna";

describe("structure.repository db integration", () => {
  const createdStructureIds: number[] = [];
  const createdOperateurIds: number[] = [];
  const createdDnaIds: number[] = [];

  const createStructure = async (type?: StructureType) => {
    const structure = await prisma.structure.create({
      data: {
        codeBhasile: `BHA-DB-TEST-${Date.now()}-${Math.random()}`,
        type,
        departementAdministratif: "50",
        structureVersions: {
          create: { effectiveDate: new Date("2020-01-01T12:00:00.000Z") },
        },
      },
    });
    createdStructureIds.push(structure.id);
    return structure;
  };

  const createDna = async (code: string) => {
    const dna = await createReferentialDna(code);
    createdDnaIds.push(dna.id);
    createdOperateurIds.push(dna.operateurId);
    return dna;
  };

  const createFileUpload = async (prefix: string) => {
    return prisma.fileUpload.create({
      data: {
        key: `${prefix}-${Date.now()}-${randomUUID()}`,
        mimeType: "application/pdf",
        fileSize: 42,
        originalName: `${prefix}.pdf`,
      },
    });
  };

  const updateStructureAndFetch = async <T>(
    structureId: number,
    payload: Record<string, unknown>,
    fetchData: () => Promise<T>
  ): Promise<T> => {
    await updateOne({
      id: structureId,
      ...payload,
    });
    return fetchData();
  };

  const fetchCurrentVersion = (structureId: number) =>
    prisma.structureVersion.findFirstOrThrow({
      where: {
        structureId,
        structureVersionTransformationId: null,
      },
      orderBy: [{ effectiveDate: "desc" }, { id: "desc" }],
      include: {
        contacts: true,
        adresses: true,
        antennes: true,
        structureFinesses: { include: { finess: true } },
        dnaStructures: { include: { dna: true } },
      },
    });

  afterAll(async () => {
    if (createdStructureIds.length > 0) {
      await prisma.structure.deleteMany({
        where: {
          id: {
            in: createdStructureIds,
          },
        },
      });
    }

    if (createdDnaIds.length > 0) {
      await prisma.dna.deleteMany({
        where: {
          id: {
            in: createdDnaIds,
          },
        },
      });
    }

    if (createdOperateurIds.length > 0) {
      await prisma.operateur.deleteMany({
        where: {
          id: {
            in: createdOperateurIds,
          },
        },
      });
    }
  });

  it("met à jour tous les champs scalaires de la structure en un seul appel", async () => {
    // GIVEN: an empty structure
    const structure = await createStructure();
    const creationDate = "2020-02-02T00:00:00.000Z";
    const date303 = "2021-03-03T00:00:00.000Z";

    // WHEN: all scalar fields are sent in a single update
    await updateOne({
      id: structure.id,
      public: PublicType.FAMILLE,
      adresseAdministrative: "10 rue de la Paix",
      codePostalAdministratif: "75001",
      communeAdministrative: "Paris",
      type: StructureType.CADA,
      latitude: "48.8566",
      longitude: "2.3522",
      nom: "Structure test complete",
      date303,
      creationDate,
      notes: "Notes de test",
      nomOfii: "Nom OFII",
      directionTerritoriale: "DT75",
    });

    // THEN: les scalaires versionnés sont sur le rolling
    const version = await fetchCurrentVersion(structure.id);
    expect(version.public).toBe("FAMILLE");
    expect(version.adresseAdministrative).toBe("10 rue de la Paix");
    expect(version.codePostalAdministratif).toBe("75001");
    expect(version.communeAdministrative).toBe("Paris");
    expect(version.latitude?.toString()).toBe("48.8566");
    expect(version.longitude?.toString()).toBe("2.3522");
    expect(version.nom).toBe("Structure test complete");
    expect(version.notes).toBe("Notes de test");
    expect(version.nomOfii).toBe("Nom OFII");
    expect(version.directionTerritoriale).toBe("DT75");

    // creationDate / date303 sont immuables : ils vivent sur Structure, pas sur la version
    const updated = await prisma.structure.findUniqueOrThrow({
      where: { id: structure.id },
    });
    expect(updated.creationDate?.toISOString()).toBe(creationDate);
    expect(updated.date303?.toISOString()).toBe(date303);
  });

  it("met à jour la relation departementAdministratif", async () => {
    // GIVEN: a structure and its invariant department
    const structure = await createStructure();
    const departement = await prisma.departement.findFirstOrThrow({
      where: { numero: structure.departementAdministratif },
    });

    // WHEN: department number is updated
    await updateOne({
      id: structure.id,
      departementAdministratif: departement.numero,
    });

    // THEN: le rolling référence le département attendu
    const version = await fetchCurrentVersion(structure.id);
    expect(version.departementAdministratif).toBe(departement.numero);
  });

  describe("invariant département administratif", () => {
    const createStructureWithDepartement = async (numero: string) => {
      const structure = await prisma.structure.create({
        data: {
          codeBhasile: `BHA-DB-TEST-${Date.now()}-${randomUUID()}`,
          departementAdministratif: numero,
          structureVersions: {
            create: {
              effectiveDate: new Date("2020-01-01T12:00:00.000Z"),
              departementAdministratif: numero,
            },
          },
        },
      });
      createdStructureIds.push(structure.id);
      return structure;
    };

    it("rejette avec une DomainError le changement de département de la version courante", async () => {
      // GIVEN: a structure whose invariant departement is set (OFII-born)
      const premier = await prisma.departement.findFirstOrThrow();
      const second = await prisma.departement.findFirstOrThrow({
        where: { numero: { not: premier.numero } },
      });
      const structure = await createStructureWithDepartement(premier.numero);

      // WHEN/THEN: moving the current version to another departement is refused,
      // and the DomainError propagates unwrapped so the route maps it to a 400.
      await expect(
        updateOne({ id: structure.id, departementAdministratif: second.numero })
      ).rejects.toThrow(DomainError);
    });

    it("laisse changer d'adresse tant que le département reste identique", async () => {
      // GIVEN: a structure with its invariant departement set
      const departement = await prisma.departement.findFirstOrThrow();
      const structure = await createStructureWithDepartement(
        departement.numero
      );

      // WHEN: the admin address changes but the departement stays the same
      await updateOne({
        id: structure.id,
        departementAdministratif: departement.numero,
        communeAdministrative: "Nouvelle commune",
        adresseAdministrative: "2 rue Déménagée",
      });

      // THEN: the move is accepted
      const version = await fetchCurrentVersion(structure.id);
      expect(version.departementAdministratif).toBe(departement.numero);
      expect(version.communeAdministrative).toBe("Nouvelle commune");
    });

    it("laisse passer une mise à jour qui ne touche pas au département", async () => {
      // GIVEN: a structure with its invariant departement set
      const departement = await prisma.departement.findFirstOrThrow();
      const structure = await createStructureWithDepartement(
        departement.numero
      );

      // WHEN: an update carries no departement field
      await updateOne({ id: structure.id, nom: "Sans toucher au département" });

      // THEN: the scalar is updated, the departement untouched
      const version = await fetchCurrentVersion(structure.id);
      expect(version.nom).toBe("Sans toucher au département");
      expect(version.departementAdministratif).toBe(departement.numero);
    });
  });

  it("met à jour la relation operateur", async () => {
    // GIVEN: a structure and a dedicated operateur
    const structure = await createStructure();
    const operateur = await prisma.operateur.create({
      data: { name: `Operateur-test-${Date.now()}-${Math.random()}` },
    });
    createdOperateurIds.push(operateur.id);

    // WHEN: operateur is connected
    await updateOne({
      id: structure.id,
      operateur: { id: operateur.id, name: operateur.name },
    });

    // THEN: relation is updated
    const updated = await prisma.structure.findUniqueOrThrow({
      where: { id: structure.id },
    });
    expect(updated.operateurId).toBe(operateur.id);
  });

  it("remplace les contacts de la structure sur la version courante", async () => {
    // GIVEN: a structure whose rolling version already holds two contacts
    const structure = await createStructure();
    await updateOne({
      id: structure.id,
      contacts: [
        { prenom: "Alice", nom: "Legacy", email: "alice.legacy@example.test" },
        { prenom: "Bob", nom: "Legacy", email: "bob.legacy@example.test" },
      ],
    });

    // WHEN: updateOne receives a new contact list
    const newContact = {
      prenom: "Claire",
      nom: "Nouvelle",
      email: "claire@example.test",
      telephone: "0100000100",
      role: "Direction",
      perimetre: "National",
    };
    const version = await updateStructureAndFetch(
      structure.id,
      { contacts: [newContact] },
      () => fetchCurrentVersion(structure.id)
    );

    expect(version.contacts).toHaveLength(1);
    expect(version.contacts[0]).toMatchObject(newContact);
  });

  it("ne modifie pas les contacts de la version courante quand seuls des champs scalaires sont mis à jour", async () => {
    // GIVEN: a rolling version that already holds a contact
    const structure = await createStructure();
    const existingContact = {
      prenom: "Contact",
      nom: "Stable",
      email: "contact.stable@example.test",
      telephone: "0100000999",
      role: "Coordination",
      perimetre: "Regional",
    };
    await updateOne({ id: structure.id, contacts: [existingContact] });

    // WHEN: only a scalar field is updated (no contacts in the payload)
    const version = await updateStructureAndFetch(
      structure.id,
      { nom: "Nom mis à jour sans contacts" },
      () => fetchCurrentVersion(structure.id)
    );

    // THEN: the scalar is updated and the contacts are preserved
    expect(version.nom).toBe("Nom mis à jour sans contacts");
    expect(version.contacts).toHaveLength(1);
    expect(version.contacts[0]).toMatchObject(existingContact);
  });

  it("ne crée pas de nouvelle version quand le payload n'a aucun champ versionné", async () => {
    // GIVEN: a structure with only its initial version
    const structure = await createStructure();

    // WHEN: an update carries only non-versioned data (e.g. a budget)
    await updateOne({ id: structure.id, budgets: [{ year: 2024 }] });

    // THEN: no extra version is created — only the initial one remains
    const versionCount = await prisma.structureVersion.count({
      where: { structureId: structure.id },
    });
    expect(versionCount).toBe(1);
  });

  it("applique une correction sur place et préserve l'effectiveDate de la version courante", async () => {
    // GIVEN: a structure with its initial version (effectiveDate 2020-01-01)
    const structure = await createStructure();

    // WHEN: a correction updates a versioned scalar
    await updateOne({ id: structure.id, nom: "Nom corrigé" });

    // THEN: the scalar is updated on the same version, its effectiveDate untouched
    const version = await fetchCurrentVersion(structure.id);
    expect(version.nom).toBe("Nom corrigé");
    expect(version.effectiveDate?.toISOString()).toBe(
      "2020-01-01T12:00:00.000Z"
    );
    const versionCount = await prisma.structureVersion.count({
      where: { structureId: structure.id },
    });
    expect(versionCount).toBe(1);
  });

  it("lève une erreur en corrigeant une structure sans version courante (future uniquement)", async () => {
    // GIVEN: a structure whose only version is effective in the future
    const structure = await prisma.structure.create({
      data: {
        codeBhasile: `BHA-DB-TEST-${Date.now()}-${Math.random()}`,
        departementAdministratif: "50",
        structureVersions: {
          create: { effectiveDate: new Date("2099-01-01T12:00:00.000Z") },
        },
      },
    });
    createdStructureIds.push(structure.id);

    // WHEN/THEN: a versioned correction has no current version to land on → throws
    await expect(
      updateOne({ id: structure.id, nom: "Tentative de correction" })
    ).rejects.toThrow("Aucune version courante");
  });

  it("upsert les budgets de la structure par année", async () => {
    // GIVEN: an existing budget
    const structure = await createStructure();
    await prisma.budget.create({
      data: {
        structureId: structure.id,
        year: 2024,
        commentaire: "old",
      },
    });

    // WHEN: same year is sent with new values
    const newBudget = { year: 2024, commentaire: "new" };
    const budgets = await updateStructureAndFetch(
      structure.id,
      {
        budgets: [newBudget],
      },
      () =>
        prisma.budget.findMany({
          where: { structureId: structure.id },
        })
    );

    expect(budgets).toHaveLength(1);
    expect(budgets[0]).toMatchObject(newBudget);
  });

  it("conserve les budgets existants et en ajoute un nouveau pour une autre année", async () => {
    // GIVEN: existing budgets for multiple years
    const structure = await createStructure();
    const existingBudgets = [
      { year: 2021, commentaire: "budget-2021", dotationDemandee: 100000 },
      { year: 2022, commentaire: "budget-2022", dotationDemandee: 200000 },
      { year: 2023, commentaire: "budget-2023", dotationDemandee: 300000 },
      { year: 2024, commentaire: "budget-2024", dotationDemandee: 400000 },
    ];
    await prisma.budget.createMany({
      data: existingBudgets.map((budget) => ({
        structureId: structure.id,
        ...budget,
      })),
    });

    // WHEN: update contains a budget for another year
    const newBudget = {
      year: 2025,
      commentaire: "budget-2025",
      dotationDemandee: 500000,
    };
    const budgets = await updateStructureAndFetch(
      structure.id,
      {
        budgets: [newBudget],
      },
      () =>
        prisma.budget.findMany({
          where: { structureId: structure.id },
          orderBy: { year: "asc" },
        })
    );

    // THEN: existing years are kept and new year is added
    expect(budgets).toHaveLength(5);
    expect(budgets).toEqual(
      expect.arrayContaining([
        expect.objectContaining(existingBudgets[0]),
        expect.objectContaining(existingBudgets[1]),
        expect.objectContaining(existingBudgets[2]),
        expect.objectContaining(existingBudgets[3]),
        expect.objectContaining(newBudget),
      ])
    );
  });

  it("upsert les indicateursFinanciers par année et par type", async () => {
    // GIVEN: one existing indicateur
    const structure = await createStructure();
    await prisma.indicateurFinancier.create({
      data: {
        structureId: structure.id,
        year: 2024,
        type: "PREVISIONNEL",
        ETP: 1,
      },
    });

    // WHEN: same year and type is updated
    const newIndicateurFinancier = {
      year: 2024,
      type: "PREVISIONNEL" as const,
      ETP: 3,
      coutJournalier: 15,
    };
    const rows = await updateStructureAndFetch(
      structure.id,
      {
        indicateursFinanciers: [newIndicateurFinancier],
      },
      () =>
        prisma.indicateurFinancier.findMany({
          where: { structureId: structure.id },
        })
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject(newIndicateurFinancier);
  });

  it("upsert les structureTypologies par année sur la version courante", async () => {
    // GIVEN: a rolling version with one typology for 2024
    const structure = await createStructure();
    await updateOne({
      id: structure.id,
      structureTypologies: [{ year: 2024, placesAutorisees: 10 }],
    });

    // WHEN: same year receives new values
    const newStructureTypologie = { year: 2024, placesAutorisees: 25, pmr: 2 };
    const structureTypologies = await updateStructureAndFetch(
      structure.id,
      { structureTypologies: [newStructureTypologie] },
      () =>
        prisma.structureTypologie.findMany({
          where: { structureId: structure.id },
        })
    );

    expect(structureTypologies).toHaveLength(1);
    expect(structureTypologies[0]).toMatchObject(newStructureTypologie);
  });

  it("reporte les places de l'année legacy sur la version de base, sans toucher une version de transfo", async () => {
    const structure = await createStructure();

    // Version de transfo, plus récente, avec sa propre capacité : intouchable
    // par un write non-transfo.
    const transformation = await prisma.transformation.create({
      data: { type: "EXTENSION_EX_NIHILO" },
    });
    const structureVersionTransformation =
      await prisma.structureVersionTransformation.create({
        data: { transformationId: transformation.id, type: "EXTENSION" },
      });
    const transfoVersion = await prisma.structureVersion.create({
      data: {
        structureId: structure.id,
        effectiveDate: new Date("2027-06-01T12:00:00.000Z"),
        placesAutorisees: 200,
        structureVersionTransformationId: structureVersionTransformation.id,
      },
    });

    await updateOne({
      id: structure.id,
      structureTypologies: [
        { year: 2025, placesAutorisees: 100, pmr: 1, lgbt: 1, fvvTeh: 1 },
        { year: 2026, placesAutorisees: 50, pmr: 1, lgbt: 1, fvvTeh: 1 },
      ],
    });

    const baseVersion = await prisma.structureVersion.findFirstOrThrow({
      where: {
        structureId: structure.id,
        structureVersionTransformationId: null,
      },
    });
    const refreshedTransfoVersion =
      await prisma.structureVersion.findUniqueOrThrow({
        where: { id: transfoVersion.id },
      });
    const typologie2026 = await prisma.structureTypologie.findFirstOrThrow({
      where: { structureId: structure.id, year: 2026 },
    });

    // La cascade recale la version de base sur ST[2025]...
    expect(baseVersion.placesAutorisees).toBe(100);
    // ...laisse la version de transfo intacte...
    expect(refreshedTransfoVersion.placesAutorisees).toBe(200);
    // ...et la typologie ≥ seuil ne porte pas les places (elles vivent sur la SV).
    expect(typologie2026.placesAutorisees).toBeNull();
  });

  it("remplace la liste des adresses et leurs typologies sur la version courante", async () => {
    // GIVEN: a rolling version with one address
    const structure = await createStructure();
    await updateOne({
      id: structure.id,
      adresses: [
        {
          adresse: "Ancienne adresse",
          codePostal: "13000",
          commune: "Marseille",
          repartition: Repartition.COLLECTIF,
        },
      ],
    });
    const initialVersion = await fetchCurrentVersion(structure.id);
    const oldAdresseId = initialVersion.adresses[0].id;

    // WHEN: update receives a new address list
    const newAdresse = {
      adresse: "Nouvelle adresse",
      codePostal: "31000",
      commune: "Toulouse",
      repartition: Repartition.DIFFUS,
      placesAutorisees: 11,
      isQpv: true,
      isLogementSocial: true,
      communeCoordinates: { latitude: 43.6, longitude: 1.44, nom: "Toulouse" },
    };
    await updateOne({
      id: structure.id,
      adresses: [newAdresse],
    });

    // THEN: old address is removed and new one created
    const version = await fetchCurrentVersion(structure.id);
    expect(version.adresses).toHaveLength(1);
    expect(version.adresses[0].id).not.toBe(oldAdresseId);
    expect(version.adresses[0]).toMatchObject({
      adresse: newAdresse.adresse,
      codePostal: newAdresse.codePostal,
      commune: newAdresse.commune,
      repartition: "DIFFUS",
      placesAutorisees: 11,
      isQpv: true,
      isLogementSocial: true,
      communeLatitude: 43.6,
      communeLongitude: 1.44,
      communeGeocodee: "Toulouse",
    });

    // AND: une mise à jour partielle (sans commune ni code postal) garde le centre de commune
    await updateOne({
      id: structure.id,
      adresses: [{ id: version.adresses[0].id, placesAutorisees: 12 }],
    });
    const partiallyUpdated = await fetchCurrentVersion(structure.id);
    expect(partiallyUpdated.adresses[0]).toMatchObject({
      placesAutorisees: 12,
      communeLatitude: 43.6,
      communeGeocodee: "Toulouse",
    });
  });

  it("ne modifie jamais l'adresse ni l'antenne d'une autre structure dont l'id est envoyé", async () => {
    // GIVEN: another structure owning one adresse and one antenne
    const otherStructure = await createStructure();
    await updateOne({
      id: otherStructure.id,
      adresses: [{ adresse: "Adresse d'origine", placesAutorisees: 5 }],
      antennes: [{ name: "Antenne d'origine" }],
    });
    const otherVersion = await fetchCurrentVersion(otherStructure.id);
    const foreignAdresseId = otherVersion.adresses[0].id;
    const foreignAntenneId = otherVersion.antennes[0].id;

    // WHEN: a structure update sends the ids of the other structure's rows
    const structure = await createStructure();
    await updateOne({
      id: structure.id,
      adresses: [
        {
          id: foreignAdresseId,
          adresse: "Adresse piratée",
          placesAutorisees: 1,
        },
      ],
      antennes: [{ id: foreignAntenneId, name: "Antenne piratée" }],
    });

    // THEN: the other structure's rows are untouched
    const untouchedVersion = await fetchCurrentVersion(otherStructure.id);
    expect(untouchedVersion.adresses).toHaveLength(1);
    expect(untouchedVersion.adresses[0]).toMatchObject({
      id: foreignAdresseId,
      adresse: "Adresse d'origine",
      placesAutorisees: 5,
    });
    expect(untouchedVersion.antennes[0]).toMatchObject({
      id: foreignAntenneId,
      name: "Antenne d'origine",
    });

    // AND: the sent rows are created on the updated structure
    const version = await fetchCurrentVersion(structure.id);
    expect(version.adresses).toHaveLength(1);
    expect(version.adresses[0].id).not.toBe(foreignAdresseId);
    expect(version.adresses[0].adresse).toBe("Adresse piratée");
    expect(version.antennes[0].id).not.toBe(foreignAntenneId);
  });

  it("remplace la liste des antennes sur la version courante", async () => {
    // GIVEN: a rolling version with one antenne
    const structure = await createStructure();
    await updateOne({
      id: structure.id,
      antennes: [{ name: "old-antenne" }],
    });

    // WHEN: one different antenne is sent
    const newAntenne = {
      name: "new-antenne",
      commune: "Lyon",
      departement: "69",
    };
    const version = await updateStructureAndFetch(
      structure.id,
      { antennes: [newAntenne] },
      () => fetchCurrentVersion(structure.id)
    );

    expect(version.antennes).toHaveLength(1);
    expect(version.antennes[0]).toMatchObject(newAntenne);
  });

  it("remplace la liste des dnaStructures sur la version courante", async () => {
    // GIVEN: a rolling version with one dna link
    const structure = await createStructure();
    const { code: oldCode } = await createDna(`DNA-OLD-${randomUUID()}`);
    await updateOne({
      id: structure.id,
      dnaStructures: [{ dna: { code: oldCode } }],
    });

    // WHEN: a different dna code is provided
    const { code: newCode } = await createDna(`DNA-NEW-${randomUUID()}`);
    await updateOne({
      id: structure.id,
      dnaStructures: [{ description: "New DNA", dna: { code: newCode } }],
    });

    // THEN: only the new DNA link remains on the rolling version
    const version = await fetchCurrentVersion(structure.id);
    expect(version.dnaStructures).toHaveLength(1);
    expect(version.dnaStructures[0].dna.code).toBe(newCode);
    expect(version.dnaStructures[0].description).toBe("New DNA");
  });

  it("fusionne les codes DNA en doublon en un seul lien au lieu de planter", async () => {
    // GIVEN: an empty structure
    const structure = await createStructure();
    const { code: duplicatedCode } = await createDna(`DNA-DUP-${randomUUID()}`);

    // WHEN: the same DNA code is sent twice in one update (e.g. an autosaved draft)
    await updateOne({
      id: structure.id,
      dnaStructures: [
        { description: "Premier", dna: { code: duplicatedCode } },
        { description: "Doublon", dna: { code: duplicatedCode } },
      ],
    });

    // THEN: the save succeeds (no P2002) and a single link survives on the current version
    const version = await fetchCurrentVersion(structure.id);
    expect(version.dnaStructures).toHaveLength(1);
    expect(version.dnaStructures[0].dna.code).toBe(duplicatedCode);
  });

  it("getFullStructure résout la version courante dans le modèle de lecture", async () => {
    // GIVEN: a structure (type = invariant scalar) edited via the rolling write
    const structure = await createStructure(StructureType.CADA);
    await updateOne({
      id: structure.id,
      nom: "Nom versionné",
      adresses: [
        {
          adresse: "1 rue Versionnée",
          codePostal: "75001",
          commune: "Paris",
          repartition: Repartition.DIFFUS,
        },
      ],
    });

    // WHEN: the fiche is read end-to-end (findOne + résolution + merge)
    const read = await getFullStructure(structure.id, createNationalAgent());

    // THEN: the read model reflects the rolling version, not the frozen shell
    expect(read?.nom).toBe("Nom versionné");
    expect(read?.type).toBe(StructureType.CADA);
    expect(read?.adresses?.[0]?.commune).toBe("Paris");
  });

  it("remplace la liste des finesses sur la version courante", async () => {
    // GIVEN: a rolling version with one FINESS link
    const structure = await createStructure();
    await updateOne({
      id: structure.id,
      structureFinesses: [
        { finess: { code: `FIN-OLD-${Date.now()}-${randomUUID()}` } },
      ],
    });

    // WHEN: a new FINESS list is sent (description portée par le lien)
    const newCode = `FIN-NEW-${Date.now()}-${randomUUID()}`;
    const version = await updateStructureAndFetch(
      structure.id,
      {
        structureFinesses: [
          { description: "new finess", finess: { code: newCode } },
        ],
      },
      () => fetchCurrentVersion(structure.id)
    );

    expect(version.structureFinesses).toHaveLength(1);
    expect(version.structureFinesses[0].finess.code).toBe(newCode);
    expect(version.structureFinesses[0].description).toBe("new finess");
  });

  it("fusionne les codes FINESS en doublon en un seul lien au lieu de planter", async () => {
    // GIVEN: an empty structure
    const structure = await createStructure();
    const duplicatedCode = `FIN-DUP-${Date.now()}-${randomUUID()}`;

    // WHEN: the same FINESS code is sent twice in one update (e.g. an autosaved draft)
    await updateOne({
      id: structure.id,
      structureFinesses: [
        { description: "Premier", finess: { code: duplicatedCode } },
        { description: "Doublon", finess: { code: duplicatedCode } },
      ],
    });

    // THEN: the save succeeds (no P2002) and a single link survives on the current version
    const version = await fetchCurrentVersion(structure.id);
    expect(version.structureFinesses).toHaveLength(1);
    expect(version.structureFinesses[0].finess.code).toBe(duplicatedCode);
  });

  it("upsert les actesAdministratifs et supprime ceux qui manquent", async () => {
    // GIVEN: one existing acte with a file
    const structure = await createStructure();
    const oldFile = await createFileUpload("old-acte");
    await prisma.acteAdministratif.create({
      data: {
        structureId: structure.id,
        name: "Ancien acte",
        fileUploads: { connect: { key: oldFile.key } },
      },
    });
    const keptFile = await createFileUpload("new-acte");

    // WHEN: update contains only one acte bound to another file key
    const newActeAdministratif = {
      name: "Nouvel acte",
      category: "AUTRE" as const,
      fileUploads: [{ key: keptFile.key }],
    };
    const actes = await updateStructureAndFetch(
      structure.id,
      {
        actesAdministratifs: [newActeAdministratif],
      },
      () =>
        prisma.acteAdministratif.findMany({
          where: { structureId: structure.id },
          include: { fileUploads: true },
        })
    );

    expect(actes).toHaveLength(1);
    expect(actes[0].name).toBe(newActeAdministratif.name);
    expect(actes[0].category).toBe(newActeAdministratif.category);
    expect(actes[0].fileUploads).toHaveLength(1);
    expect(actes[0].fileUploads).toMatchObject([{ key: keptFile.key }]);
  });

  it("conserve un avenant ajouté à un acte existant sans fichier", async () => {
    // GIVEN: a convention already in base WITHOUT any file
    const structure = await createStructure();
    const conventionWithoutFile = await prisma.acteAdministratif.create({
      data: {
        structureId: structure.id,
        category: "CONVENTION",
        name: "Convention sans fichier",
      },
    });
    const conventionFile = await createFileUpload("convention");
    const avenantFile = await createFileUpload("avenant");

    // WHEN: the convention gains a file and an avenant is added pointing at its
    // existing id (the form sends the convention id as the avenant parentId)
    const actes = await updateStructureAndFetch(
      structure.id,
      {
        actesAdministratifs: [
          {
            id: conventionWithoutFile.id,
            category: "CONVENTION" as const,
            fileUploads: [{ key: conventionFile.key }],
          },
          {
            category: "CONVENTION" as const,
            parentId: conventionWithoutFile.id,
            fileUploads: [{ key: avenantFile.key }],
          },
        ],
      },
      () =>
        prisma.acteAdministratif.findMany({
          where: { structureId: structure.id },
          include: { fileUploads: true },
          orderBy: { id: "asc" },
        })
    );

    // THEN: the convention keeps its id and the avenant is persisted under it
    expect(actes).toHaveLength(2);

    const convention = actes.find(
      (acte) => acte.id === conventionWithoutFile.id
    );
    expect(convention).toBeDefined();
    expect(convention?.parentId).toBeNull();
    expect(convention?.fileUploads.map((file) => file.key)).toEqual([
      conventionFile.key,
    ]);

    const avenant = actes.find((acte) => acte.id !== conventionWithoutFile.id);
    expect(avenant).toBeDefined();
    expect(avenant?.parentId).toBe(conventionWithoutFile.id);
    expect(avenant?.fileUploads.map((file) => file.key)).toEqual([
      avenantFile.key,
    ]);
  });

  it("ne met pas à jour un acte appartenant à une autre structure quand son id est envoyé", async () => {
    // GIVEN: an acte owned by another structure
    const otherStructure = await createStructure();
    const otherFile = await createFileUpload("other-acte");
    const foreignActe = await prisma.acteAdministratif.create({
      data: {
        structureId: otherStructure.id,
        category: "CONVENTION",
        name: "Acte d'une autre structure",
        fileUploads: { connect: { key: otherFile.key } },
      },
    });

    // WHEN: the saved structure sends a payload carrying the foreign acte id
    const structure = await createStructure();
    const newFile = await createFileUpload("hijack");
    const { foreignAfter, ownActes } = await updateStructureAndFetch(
      structure.id,
      {
        actesAdministratifs: [
          {
            id: foreignActe.id,
            category: "CONVENTION" as const,
            name: "Tentative de réassignation",
            fileUploads: [{ key: newFile.key }],
          },
        ],
      },
      async () => ({
        foreignAfter: await prisma.acteAdministratif.findUniqueOrThrow({
          where: { id: foreignActe.id },
          include: { fileUploads: true },
        }),
        ownActes: await prisma.acteAdministratif.findMany({
          where: { structureId: structure.id },
          include: { fileUploads: true },
        }),
      })
    );

    // THEN: the foreign acte is untouched (owner, fields and file preserved)
    expect(foreignAfter.structureId).toBe(otherStructure.id);
    expect(foreignAfter.name).toBe("Acte d'une autre structure");
    expect(foreignAfter.fileUploads.map((file) => file.key)).toEqual([
      otherFile.key,
    ]);

    // AND: the saving structure gets its own brand-new acte instead
    expect(ownActes).toHaveLength(1);
    expect(ownActes[0].id).not.toBe(foreignActe.id);
    expect(ownActes[0].fileUploads.map((file) => file.key)).toEqual([
      newFile.key,
    ]);
  });

  it("upsert les documentsFinanciers et supprime ceux qui manquent", async () => {
    // GIVEN: one existing document financier with file
    const structure = await createStructure();
    const oldFile = await createFileUpload("old-doc");
    await prisma.documentFinancier.create({
      data: {
        structureId: structure.id,
        year: 2024,
        category: "AUTRE_FINANCIER",
        fileUploads: { connect: { key: oldFile.key } },
      },
    });
    const newFile = await createFileUpload("new-doc");

    // WHEN: update contains only the new file
    const newDocumentFinancier = {
      year: 2025,
      name: "Document financier test",
      category: "AUTRE_FINANCIER" as const,
      granularity: "STRUCTURE" as const,
      fileUploads: [{ key: newFile.key }],
    };
    const docs = await updateStructureAndFetch(
      structure.id,
      {
        documentsFinanciers: [newDocumentFinancier],
      },
      () =>
        prisma.documentFinancier.findMany({
          where: { structureId: structure.id },
          include: { fileUploads: true },
        })
    );

    expect(docs).toHaveLength(1);
    expect(docs[0].year).toBe(newDocumentFinancier.year);
    expect(docs[0].name).toBe(newDocumentFinancier.name);
    expect(docs[0].category).toBe(newDocumentFinancier.category);
    expect(docs[0].granularity).toBe(newDocumentFinancier.granularity);
    expect(docs[0].fileUploads).toHaveLength(1);
    expect(docs[0].fileUploads).toMatchObject([{ key: newFile.key }]);
  });

  it("remplace la liste des controles", async () => {
    // GIVEN: one existing controle
    const structure = await createStructure();
    await prisma.controle.create({
      data: {
        structureId: structure.id,
        date: new Date("2024-01-01T00:00:00.000Z"),
        type: "INOPINE",
      },
    });
    const file = await createFileUpload("controle");

    // WHEN: sending a new controle list
    const newControle = {
      date: "2025-01-01T00:00:00.000Z",
      type: ControleType.PROGRAMME,
      fileUploads: [{ key: file.key, id: file.id }],
    };
    const controles = await updateStructureAndFetch(
      structure.id,
      {
        controles: [newControle],
      },
      () =>
        prisma.controle.findMany({
          where: { structureId: structure.id },
          include: { fileUploads: true },
        })
    );

    expect(controles).toHaveLength(1);
    expect(controles[0].type).toBe("PROGRAMME");
    expect(
      controles[0].fileUploads.map((fileUpload) => fileUpload.key)
    ).toContain(file.key);
  });

  it("refuse la clé du contrôle d'une autre structure sans déplacer le fichier", async () => {
    const otherStructure = await createStructure();
    const structure = await createStructure();
    const file = await createFileUpload("controle-autre-structure");
    const foreignControle = await prisma.controle.create({
      data: {
        structureId: otherStructure.id,
        date: new Date("2024-01-01T00:00:00.000Z"),
        type: "PROGRAMME",
        fileUploads: { connect: { key: file.key } },
      },
    });

    const error = await updateOne({
      id: structure.id,
      controles: [
        {
          date: "2025-01-01T00:00:00.000Z",
          type: ControleType.PROGRAMME,
          fileUploads: [{ key: file.key, id: file.id }],
        },
      ],
    }).catch((caughtError: unknown) => caughtError);

    const fileAfter = await prisma.fileUpload.findUniqueOrThrow({
      where: { key: file.key },
    });
    expect(fileAfter.controleId).toBe(foreignControle.id);
    expect(error).toMatchObject({ name: "DomainError", status: 409 });
  });

  it("refuse la clé de l'évaluation d'une autre structure sans déplacer le fichier", async () => {
    const otherStructure = await createStructure();
    const structure = await createStructure();
    const file = await createFileUpload("evaluation-autre-structure");
    const foreignEvaluation = await prisma.evaluation.create({
      data: {
        structureId: otherStructure.id,
        date: new Date("2024-01-01T00:00:00.000Z"),
        fileUploads: { connect: { key: file.key } },
      },
    });

    const error = await updateOne({
      id: structure.id,
      evaluations: [
        {
          date: "2025-01-01T00:00:00.000Z",
          fileUploads: [{ key: file.key }],
        },
      ],
    }).catch((caughtError: unknown) => caughtError);

    const fileAfter = await prisma.fileUpload.findUniqueOrThrow({
      where: { key: file.key },
    });
    expect(fileAfter.evaluationId).toBe(foreignEvaluation.id);
    expect(error).toMatchObject({ name: "DomainError", status: 409 });
  });

  it("ne met pas à jour le contrôle d'une autre structure quand son id est envoyé", async () => {
    const otherStructure = await createStructure();
    const structure = await createStructure();
    const foreignDate = new Date("2024-01-01T00:00:00.000Z");
    const foreignControle = await prisma.controle.create({
      data: {
        structureId: otherStructure.id,
        date: foreignDate,
        type: "PROGRAMME",
      },
    });
    const file = await createFileUpload("controle-id-etranger");

    await updateOne({
      id: structure.id,
      controles: [
        {
          id: foreignControle.id,
          date: "2025-01-01T00:00:00.000Z",
          type: ControleType.INOPINE,
          fileUploads: [{ key: file.key, id: file.id }],
        },
      ],
    });

    const foreignAfter = await prisma.controle.findUniqueOrThrow({
      where: { id: foreignControle.id },
      include: { fileUploads: true },
    });
    expect(foreignAfter.structureId).toBe(otherStructure.id);
    expect(foreignAfter.date).toEqual(foreignDate);
    expect(foreignAfter.type).toBe("PROGRAMME");
    expect(foreignAfter.fileUploads).toHaveLength(0);

    const ownControles = await prisma.controle.findMany({
      where: { structureId: structure.id },
      include: { fileUploads: true },
    });
    expect(ownControles).toHaveLength(1);
    expect(ownControles[0].id).not.toBe(foreignControle.id);
    expect(ownControles[0].fileUploads.map(({ key }) => key)).toEqual([
      file.key,
    ]);
  });

  it("ne met pas à jour l'évaluation d'une autre structure quand son id est envoyé", async () => {
    const otherStructure = await createStructure();
    const structure = await createStructure();
    const foreignEvaluation = await prisma.evaluation.create({
      data: {
        structureId: otherStructure.id,
        date: new Date("2024-01-01T00:00:00.000Z"),
        notePersonne: 1,
      },
    });
    const file = await createFileUpload("evaluation-id-etranger");

    await updateOne({
      id: structure.id,
      evaluations: [
        {
          id: foreignEvaluation.id,
          date: "2025-01-01T00:00:00.000Z",
          notePersonne: 5,
          fileUploads: [{ key: file.key }],
        },
      ],
    });

    const foreignAfter = await prisma.evaluation.findUniqueOrThrow({
      where: { id: foreignEvaluation.id },
      include: { fileUploads: true },
    });
    expect(foreignAfter.structureId).toBe(otherStructure.id);
    expect(foreignAfter.notePersonne).toBe(1);
    expect(foreignAfter.fileUploads).toHaveLength(0);

    const ownEvaluations = await prisma.evaluation.findMany({
      where: { structureId: structure.id },
      include: { fileUploads: true },
    });
    expect(ownEvaluations).toHaveLength(1);
    expect(ownEvaluations[0].id).not.toBe(foreignEvaluation.id);
    expect(ownEvaluations[0].fileUploads.map(({ key }) => key)).toEqual([
      file.key,
    ]);
  });

  it("met à jour le contrôle de la structure et garde son fichier quand son id est envoyé", async () => {
    const structure = await createStructure();
    const file = await createFileUpload("controle-meme-structure");
    const controle = await prisma.controle.create({
      data: {
        structureId: structure.id,
        date: new Date("2024-01-01T00:00:00.000Z"),
        type: "PROGRAMME",
        fileUploads: { connect: { key: file.key } },
      },
    });

    await updateOne({
      id: structure.id,
      controles: [
        {
          id: controle.id,
          date: "2025-01-01T00:00:00.000Z",
          type: ControleType.INOPINE,
          fileUploads: [{ key: file.key, id: file.id }],
        },
      ],
    });

    const fileAfter = await prisma.fileUpload.findUniqueOrThrow({
      where: { key: file.key },
    });
    expect(fileAfter.controleId).toBe(controle.id);
    const controles = await prisma.controle.findMany({
      where: { structureId: structure.id },
    });
    expect(controles).toHaveLength(1);
    expect(controles[0].type).toBe("INOPINE");
  });

  it("met à jour l'évaluation de la structure et garde son fichier quand son id est envoyé", async () => {
    const structure = await createStructure();
    const file = await createFileUpload("evaluation-meme-structure");
    const evaluation = await prisma.evaluation.create({
      data: {
        structureId: structure.id,
        date: new Date("2024-01-01T00:00:00.000Z"),
        fileUploads: { connect: { key: file.key } },
      },
    });

    await updateOne({
      id: structure.id,
      evaluations: [
        {
          id: evaluation.id,
          date: "2025-01-01T00:00:00.000Z",
          notePersonne: 5,
          fileUploads: [{ key: file.key }],
        },
      ],
    });

    const fileAfter = await prisma.fileUpload.findUniqueOrThrow({
      where: { key: file.key },
    });
    expect(fileAfter.evaluationId).toBe(evaluation.id);
    const evaluations = await prisma.evaluation.findMany({
      where: { structureId: structure.id },
    });
    expect(evaluations).toHaveLength(1);
    expect(evaluations[0].notePersonne).toBe(5);
  });

  it("remplace la liste des evaluations", async () => {
    // GIVEN: one existing evaluation
    const structure = await createStructure();
    await prisma.evaluation.create({
      data: {
        structureId: structure.id,
        date: new Date("2024-01-01T00:00:00.000Z"),
        notePersonne: 1,
      },
    });
    const file = await createFileUpload("evaluation");

    // WHEN: sending a new evaluations list
    const newEvaluation = {
      date: "2025-02-01T00:00:00.000Z",
      notePersonne: 3,
      notePro: 2,
      noteStructure: 5,
      fileUploads: [{ key: file.key }],
    };
    const evaluations = await updateStructureAndFetch(
      structure.id,
      {
        evaluations: [newEvaluation],
      },
      () =>
        prisma.evaluation.findMany({
          where: { structureId: structure.id },
          include: { fileUploads: true },
        })
    );

    expect(evaluations).toHaveLength(1);
    expect(evaluations[0]).toMatchObject({
      notePersonne: newEvaluation.notePersonne,
      notePro: newEvaluation.notePro,
      noteStructure: newEvaluation.noteStructure,
    });
    expect(
      evaluations[0].fileUploads.map((fileUpload) => fileUpload.key)
    ).toContain(file.key);
  });

  it("upsert les forms et formSteps par slugs de définition/étape", async () => {
    // GIVEN: a structure and one existing form bound to a definition
    const structure = await createStructure();
    const formDefinition = await prisma.formDefinition.findFirstOrThrow({
      where: {
        stepsDefinition: {
          some: {},
        },
      },
      include: { stepsDefinition: true },
    });
    const firstStep = formDefinition.stepsDefinition[0];
    if (!firstStep) {
      throw new Error("No step definition found to test forms update");
    }

    // WHEN: form status and first step are updated by slug
    const newForm = {
      id: 0,
      status: false,
      formDefinition: {
        id: formDefinition.id,
        slug: formDefinition.slug,
        name: formDefinition.name,
        version: formDefinition.version,
      },
      formSteps: [
        {
          id: 0,
          status: StepStatus.FINALISE,
          stepDefinition: {
            id: firstStep.id,
            slug: firstStep.slug,
            label: firstStep.label,
          },
        },
      ],
    };
    await updateOne({
      id: structure.id,
      forms: [newForm],
    });

    // THEN: the structure form and step are upserted
    const form = await prisma.form.findUniqueOrThrow({
      where: {
        structureId_formDefinitionId: {
          structureId: structure.id,
          formDefinitionId: formDefinition.id,
        },
      },
      include: { formSteps: true },
    });
    expect(form.status).toBe(newForm.status);
    expect(form.formDefinitionId).toBe(formDefinition.id);
    expect(form.formSteps).toHaveLength(1);
    expect(form.formSteps[0].stepDefinitionId).toBe(firstStep.id);
    expect(form.formSteps[0].status).toBe(newForm.formSteps[0].status);
  });

  it("upsert les structureMillesimes par année", async () => {
    // GIVEN: one existing millesime
    const structure = await createStructure();
    await prisma.structureMillesime.create({
      data: {
        structureId: structure.id,
        year: 2024,
        cpom: false,
      },
    });

    // WHEN: same year is updated
    const newStructureMillesime = {
      year: 2024,
      cpom: true,
      operateurComment: "Updated comment",
    };
    const rows = await updateStructureAndFetch(
      structure.id,
      {
        structureMillesimes: [newStructureMillesime],
      },
      () =>
        prisma.structureMillesime.findMany({
          where: { structureId: structure.id },
        })
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject(newStructureMillesime);
  });

  describe("résolution liste/carte", () => {
    const createdTransformationIds: number[] = [];
    const createdSvtIds: number[] = [];
    const user = createNationalAgent();

    const baseSearch: SearchProps = {
      search: null,
      page: null,
      types: null,
      departements: null,
      operateurs: null,
      column: null,
      direction: null,
      selection: true,
      isFinalised: false,
      user,
    };

    const listStructures = async (overrides: Partial<SearchProps>) => {
      const { structures } = await getFullStructures({
        ...baseSearch,
        ...overrides,
      });
      return structures;
    };

    const createTransfoVersion = async (
      structureId: number,
      {
        nom,
        effectiveDate,
        formStatus,
      }: {
        nom: string;
        effectiveDate: string;
        formStatus: boolean;
      }
    ) => {
      const formDefinition = await prisma.formDefinition.findFirstOrThrow();
      const transformation = await prisma.transformation.create({
        data: { type: "EXTENSION_EX_NIHILO" },
      });
      createdTransformationIds.push(transformation.id);
      const form = await prisma.form.create({
        data: {
          transformationId: transformation.id,
          formDefinitionId: formDefinition.id,
          status: formStatus,
        },
      });
      const svt = await prisma.structureVersionTransformation.create({
        data: {
          transformationId: transformation.id,
          type: "EXTENSION",
          structureType: StructureType.HUDA,
        },
      });
      createdSvtIds.push(svt.id);
      await prisma.structureVersion.create({
        data: {
          structureId,
          structureVersionTransformationId: svt.id,
          effectiveDate,
          nom,
        },
      });
      return { form };
    };

    afterAll(async () => {
      if (createdSvtIds.length > 0) {
        await prisma.structureVersionTransformation.deleteMany({
          where: { id: { in: createdSvtIds } },
        });
      }
      if (createdTransformationIds.length > 0) {
        await prisma.transformation.deleteMany({
          where: { id: { in: createdTransformationIds } },
        });
      }
    });

    it("la liste reflète les scalaires et relations de la version résolue", async () => {
      // GIVEN: a structure (type = invariant Structure scalar) edited via the rolling write
      const structure = await createStructure(StructureType.HUDA);
      const nom = `Liste-Nom-${randomUUID()}`;
      const { code: dnaCode } = await createDna(`DNA-LST-${randomUUID()}`);
      await updateOne({
        id: structure.id,
        nom,
        adresses: [
          {
            adresse: "1 rue Résolue",
            codePostal: "75001",
            commune: "Paris",
            repartition: Repartition.DIFFUS,
            placesAutorisees: 42,
            isQpv: false,
            isLogementSocial: false,
          },
        ],
        structureTypologies: [{ year: 2025, placesAutorisees: 42 }],
        dnaStructures: [{ dna: { code: dnaCode } }],
      });

      // WHEN: the structure is read through the list path
      const structures = await listStructures({
        search: structure.codeBhasile,
      });
      const row = structures.find(
        (structureApiRead) =>
          structureApiRead.codeBhasile === structure.codeBhasile
      );

      // THEN: the list reflects the resolved version, not the frozen (null) shell
      expect(row).toBeDefined();
      expect(row?.type).toBe(StructureType.HUDA);
      expect(row?.nom).toBe(nom);
      expect(row?.typeBati).toBe(Repartition.DIFFUS);
      expect(row?.currentPlaces?.placesAutorisees).toBe(42);
      expect(
        row?.dnaStructures?.some(
          (dnaStructure) => dnaStructure.dna.code === dnaCode
        )
      ).toBe(true);
    });

    it("la recherche et le filtre type portent sur la version résolue", async () => {
      // GIVEN: a structure typed CADA (invariant) whose versioned nom lives on the rolling version
      const structure = await createStructure(StructureType.CADA);
      const nom = `Recherche-${randomUUID()}`;
      await updateOne({ id: structure.id, nom });

      // WHEN/THEN: searching by the resolved nom finds the structure
      const byNom = await listStructures({ search: nom });
      expect(
        byNom.some(
          (structureApiRead) =>
            structureApiRead.codeBhasile === structure.codeBhasile
        )
      ).toBe(true);

      // AND: filtering by the resolved type includes it
      const byType = await listStructures({
        search: structure.codeBhasile,
        types: StructureType.CADA,
      });
      expect(
        byType.some(
          (structureApiRead) =>
            structureApiRead.codeBhasile === structure.codeBhasile
        )
      ).toBe(true);

      // AND: filtering by another type excludes it
      const byOtherType = await listStructures({
        search: structure.codeBhasile,
        types: StructureType.HUDA,
      });
      expect(
        byOtherType.some(
          (structureApiRead) =>
            structureApiRead.codeBhasile === structure.codeBhasile
        )
      ).toBe(false);
    });

    it("fiche et liste résolvent la même version", async () => {
      // GIVEN: a structure typed HUDA (invariant) edited via the rolling write
      const structure = await createStructure(StructureType.HUDA);
      const nom = `Coherence-${randomUUID()}`;
      await updateOne({ id: structure.id, nom });

      // WHEN: read through both the fiche and the list
      const fiche = await getFullStructure(structure.id, createNationalAgent());
      const [listRow] = await listStructures({ search: structure.codeBhasile });

      // THEN: both resolve the version identically
      expect(fiche?.type).toBe(StructureType.HUDA);
      expect(listRow?.type).toBe(fiche?.type);
      expect(listRow?.nom).toBe(fiche?.nom);
    });

    it("gate transfo : brouillon ignoré, finalisé gagnant — fiche et liste d'accord", async () => {
      // GIVEN: a rolling version dated in the past (type is an invariant Structure scalar,
      // so version resolution is observed via nom, which does vary per version)
      const structure = await createStructure(StructureType.CADA);
      const rollingNom = `Rolling-${randomUUID()}`;
      const transfoNom = `Transfo-${randomUUID()}`;
      await updateOne({
        id: structure.id,
        nom: rollingNom,
      });
      const rolling = await fetchCurrentVersion(structure.id);
      await prisma.structureVersion.update({
        where: { id: rolling.id },
        data: { effectiveDate: new Date("2026-01-01T00:00:00.000Z") },
      });

      // AND: a more recent transfo version (different nom) whose form is not finalised
      const { form } = await createTransfoVersion(structure.id, {
        nom: transfoNom,
        effectiveDate: "2026-03-01T00:00:00.000Z",
        formStatus: false,
      });

      // WHEN: the transfo form is a draft -> it is ignored, the rolling wins
      const ficheDraft = await getFullStructure(
        structure.id,
        createNationalAgent()
      );
      const [listDraft] = await listStructures({
        search: structure.codeBhasile,
      });
      expect(ficheDraft?.nom).toBe(rollingNom);
      expect(listDraft?.nom).toBe(rollingNom);

      // WHEN: the transfo form is finalised -> the more recent transfo version wins
      await prisma.form.update({
        where: { id: form.id },
        data: { status: true },
      });
      const ficheFinal = await getFullStructure(
        structure.id,
        createNationalAgent()
      );
      const [listFinal] = await listStructures({
        search: structure.codeBhasile,
      });
      expect(ficheFinal?.nom).toBe(transfoNom);
      expect(listFinal?.nom).toBe(transfoNom);
    });
  });

  describe("contrat finalisation et visibilité", () => {
    const createdTransformationIds: number[] = [];
    const createdSvtIds: number[] = [];
    const user = createNationalAgent();
    // selection: false -> exerce le filtre de visibilité (EXISTS Form OR bornFromCreation)
    const baseSearch: SearchProps = {
      search: null,
      page: null,
      types: null,
      departements: null,
      operateurs: null,
      column: null,
      direction: null,
      selection: false,
      isFinalised: false,
      user,
    };

    const listBy = async (
      codeBhasile: string,
      overrides: Partial<SearchProps> = {}
    ) => {
      const { structures } = await getFullStructures({
        ...baseSearch,
        search: codeBhasile,
        ...overrides,
      });
      return structures;
    };

    const findRow = (
      structures: Awaited<ReturnType<typeof listBy>>,
      codeBhasile: string
    ) => structures.find((structure) => structure.codeBhasile === codeBhasile);

    // Coquille sans version (comme une structure née d'une transfo, avant versions)
    const createShellStructure = async () => {
      const structure = await prisma.structure.create({
        data: {
          codeBhasile: `BHA-DB-TEST-${Date.now()}-${randomUUID()}`,
          departementAdministratif: "50",
        },
      });
      createdStructureIds.push(structure.id);
      return structure;
    };

    const addTransfoVersion = async (
      structureId: number,
      {
        svtType,
        effectiveDate,
      }: {
        svtType: "CREATION" | "EXTENSION";
        effectiveDate: string;
      }
    ) => {
      const formDefinition = await prisma.formDefinition.findFirstOrThrow();
      const transformation = await prisma.transformation.create({
        data: { type: "OUVERTURE_EX_NIHILO" },
      });
      createdTransformationIds.push(transformation.id);
      // Form de la transfo à true : sinon la version n'est pas "courante" (currentVersionWhere)
      await prisma.form.create({
        data: {
          transformationId: transformation.id,
          formDefinitionId: formDefinition.id,
          status: true,
        },
      });
      const svt = await prisma.structureVersionTransformation.create({
        data: {
          transformationId: transformation.id,
          type: svtType,
          structureType: StructureType.CADA,
        },
      });
      createdSvtIds.push(svt.id);
      await prisma.structureVersion.create({
        data: {
          structureId,
          structureVersionTransformationId: svt.id,
          effectiveDate,
          nom: `V-${randomUUID()}`,
        },
      });
    };

    // Née d'une transfo CREATION : coquille + version liée à une SVT CREATION, aucun form finalisation
    const createCreationBornStructure = async () => {
      const structure = await createShellStructure();
      await addTransfoVersion(structure.id, {
        svtType: "CREATION",
        effectiveDate: "2020-01-01T12:00:00.000Z",
      });
      return structure;
    };

    // Normale : version classique (transfo null) + form finalisation-v1 au statut voulu
    const createStructureWithFinalisationForm = async (status: boolean) => {
      const structure = await createStructure();
      const formDefinition = await prisma.formDefinition.findUniqueOrThrow({
        where: { slug: "finalisation-v1" },
      });
      await prisma.form.create({
        data: {
          structureId: structure.id,
          formDefinitionId: formDefinition.id,
          status,
        },
      });
      return structure;
    };

    afterAll(async () => {
      if (createdSvtIds.length > 0) {
        await prisma.structureVersionTransformation.deleteMany({
          where: { id: { in: createdSvtIds } },
        });
      }
      if (createdTransformationIds.length > 0) {
        await prisma.transformation.deleteMany({
          where: { id: { in: createdTransformationIds } },
        });
      }
    });

    it("une structure née d'une transfo CREATION apparaît dans la liste et est finalisée", async () => {
      // GIVEN: a structure born from a CREATION block (no finalisation form)
      const structure = await createCreationBornStructure();

      // WHEN: read through the (paginated) list path
      const row = findRow(
        await listBy(structure.codeBhasile),
        structure.codeBhasile
      );

      // THEN: it is visible despite having no finalisation form, and counts as finalised
      expect(row).toBeDefined();
      expect(row?.isFinalised).toBe(true);

      // AND: the detail read (TS .some() realization) agrees with the SQL one
      const fiche = await getFullStructure(structure.id, createNationalAgent());
      expect(fiche?.isFinalised).toBe(true);
    });

    it("une coquille sans form ni transfo (référentiel) reste cachée de la liste", async () => {
      // GIVEN: a bare structure with a current version but no form and no transfo
      const structure = await createStructure();

      // WHEN/THEN: the visibility filter excludes it
      const row = findRow(
        await listBy(structure.codeBhasile),
        structure.codeBhasile
      );
      expect(row).toBeUndefined();
    });

    it("une normale finalisée est visible et finalisée ; non finalisée est visible mais non finalisée", async () => {
      // GIVEN: one finalised and one in-progress structure
      const finalised = await createStructureWithFinalisationForm(true);
      const inProgress = await createStructureWithFinalisationForm(false);

      // THEN: both appear in the managed list (selection: false)
      const finalisedRow = findRow(
        await listBy(finalised.codeBhasile),
        finalised.codeBhasile
      );
      const inProgressRow = findRow(
        await listBy(inProgress.codeBhasile),
        inProgress.codeBhasile
      );
      expect(finalisedRow?.isFinalised).toBe(true);
      expect(inProgressRow?.isFinalised).toBe(false);
    });

    it("ne montre à un non-agent que les structures finalisées, en liste comme en fiche", async () => {
      const nonAgent = createSessionUser({
        isAgent: false,
        grants: [createSessionGrant({ isNational: true })],
      });
      const finalised = await createStructureWithFinalisationForm(true);
      const inProgress = await createStructureWithFinalisationForm(false);

      const finalisedRow = findRow(
        await listBy(finalised.codeBhasile, { user: nonAgent }),
        finalised.codeBhasile
      );
      const inProgressRow = findRow(
        await listBy(inProgress.codeBhasile, { user: nonAgent }),
        inProgress.codeBhasile
      );

      expect(finalisedRow).toBeDefined();
      expect(inProgressRow).toBeUndefined();
      expect(await getFullStructure(finalised.id, nonAgent)).not.toBeNull();
      expect(await getFullStructure(inProgress.id, nonAgent)).toBeNull();
    });

    it("CREATION puis EXTENSION : finalisée via l'historique, pas via la version courante", async () => {
      // GIVEN: a CREATION-born structure later extended (current version = EXTENSION)
      const structure = await createCreationBornStructure();
      await addTransfoVersion(structure.id, {
        svtType: "EXTENSION",
        effectiveDate: "2021-06-01T12:00:00.000Z",
      });

      // THEN: still finalised (the CREATION lives in history, not in the current version)
      const row = findRow(
        await listBy(structure.codeBhasile),
        structure.codeBhasile
      );
      expect(row).toBeDefined();
      expect(row?.isFinalised).toBe(true);

      // AND: the detail .some() realization also scans history, not just the current EXTENSION
      const fiche = await getFullStructure(structure.id, createNationalAgent());
      expect(fiche?.isFinalised).toBe(true);
    });

    it("une CREATION future-datée n'est pas encore finalisée (détail et liste cohérents)", async () => {
      // GIVEN: a structure whose only version is a CREATION effective in the future
      const structure = await createShellStructure();
      await addTransfoVersion(structure.id, {
        svtType: "CREATION",
        effectiveDate: "2099-01-01T12:00:00.000Z",
      });

      // THEN: hidden from the list (no current version yet)
      const row = findRow(
        await listBy(structure.codeBhasile),
        structure.codeBhasile
      );
      expect(row).toBeUndefined();

      // AND: detail agrees — born-from-creation only counts once the CREATION is effective,
      // so isFinalised is false instead of the loose .some() returning true.
      const fiche = await getFullStructure(structure.id, createNationalAgent());
      expect(fiche?.isFinalised).toBe(false);
    });

    it("le filtre finalised=true inclut une structure née d'une CREATION et exclut une non finalisée", async () => {
      // GIVEN: a CREATION-born structure and an in-progress normal one
      const creationBorn = await createCreationBornStructure();
      const inProgress = await createStructureWithFinalisationForm(false);

      // THEN: the finalised filter keeps the CREATION-born, drops the in-progress
      expect(
        findRow(
          await listBy(creationBorn.codeBhasile, { isFinalised: true }),
          creationBorn.codeBhasile
        )
      ).toBeDefined();
      expect(
        findRow(
          await listBy(inProgress.codeBhasile, { isFinalised: true }),
          inProgress.codeBhasile
        )
      ).toBeUndefined();
    });
  });

  describe("résolution lectures scalaires", () => {
    const createdTransformationIds: number[] = [];
    const createdSvtIds: number[] = [];
    const createdCpomIds: number[] = [];

    const createTransfoVersion = async (
      structureId: number,
      {
        effectiveDate,
        formStatus,
        type,
        ...scalars
      }: {
        effectiveDate: string;
        formStatus: boolean;
        type?: StructureType;
        nom?: string;
        departementAdministratif?: string;
        communeAdministrative?: string;
      }
    ) => {
      const formDefinition = await prisma.formDefinition.findFirstOrThrow();
      const transformation = await prisma.transformation.create({
        data: { type: "EXTENSION_EX_NIHILO" },
      });
      createdTransformationIds.push(transformation.id);
      const form = await prisma.form.create({
        data: {
          transformationId: transformation.id,
          formDefinitionId: formDefinition.id,
          status: formStatus,
        },
      });
      const svt = await prisma.structureVersionTransformation.create({
        data: {
          transformationId: transformation.id,
          type: "EXTENSION",
          structureType: type,
        },
      });
      createdSvtIds.push(svt.id);
      await prisma.structureVersion.create({
        data: {
          structureId,
          structureVersionTransformationId: svt.id,
          effectiveDate,
          ...scalars,
        },
      });
      return { form };
    };

    afterAll(async () => {
      if (createdSvtIds.length > 0) {
        await prisma.structureVersionTransformation.deleteMany({
          where: { id: { in: createdSvtIds } },
        });
      }
      if (createdTransformationIds.length > 0) {
        await prisma.transformation.deleteMany({
          where: { id: { in: createdTransformationIds } },
        });
      }
      if (createdCpomIds.length > 0) {
        await prisma.cpom.deleteMany({
          where: { id: { in: createdCpomIds } },
        });
      }
    });

    it("getStructureScope lit le département scalaire immuable et ignore les versions", async () => {
      // GIVEN: a structure whose reference departement is frozen on Structure
      const structure = await createStructure();
      const firstDepartement = await prisma.departement.findFirstOrThrow();
      const secondDepartement = await prisma.departement.findFirstOrThrow({
        where: { numero: { not: firstDepartement.numero } },
      });
      await prisma.structure.update({
        where: { id: structure.id },
        data: { departementAdministratif: firstDepartement.numero },
      });

      // AND: a finalised transfo version claiming another departement — an
      // inconsistency the app guard forbids but legacy rows can still carry
      await createTransfoVersion(structure.id, {
        effectiveDate: "2021-01-01T00:00:00.000Z",
        formStatus: true,
        departementAdministratif: secondDepartement.numero,
      });

      // WHEN/THEN: the PUT gate stays on the structure scalar
      expect(
        (await getStructureScope(structure.id)).departementAdministratif
      ).toBe(firstDepartement.numero);
    });

    it("getFullStructure résout type/commune des structures liées d'un CPOM via leur version courante", async () => {
      // GIVEN: a host and a partner sharing a CPOM, the partner's type/commune
      // living only on its current version
      const hostStructure = await createStructure();
      const partnerStructure = await createStructure(StructureType.CADA);
      await updateOne({
        id: partnerStructure.id,
        communeAdministrative: "Lyon",
      });
      const operateur = await prisma.operateur.create({
        data: { name: `Operateur-cpom-${randomUUID()}` },
      });
      createdOperateurIds.push(operateur.id);
      const cpom = await prisma.cpom.create({
        data: {
          operateurId: operateur.id,
          structures: {
            create: [
              { structureId: hostStructure.id },
              { structureId: partnerStructure.id },
            ],
          },
        },
      });
      createdCpomIds.push(cpom.id);

      // WHEN: the host fiche is read
      const fiche = await getFullStructure(
        hostStructure.id,
        createNationalAgent()
      );

      // THEN: the linked partner reflects its version, not the frozen scalar
      const linkedPartner = fiche?.cpomStructures
        ?.flatMap((cpomStructure) => cpomStructure.cpom?.structures ?? [])
        .find((linked) => linked.structure?.id === partnerStructure.id);
      expect(linkedPartner?.structure?.type).toBe(StructureType.CADA);
      expect(linkedPartner?.structure?.communeAdministrative).toBe("Lyon");
    });
  });

  describe("validation des formulaires de structure", () => {
    const FINALISATION_STEP_SLUGS = [
      "01-identification",
      "02-documents-financiers",
      "03-finance",
      "04-controles",
      "05-documents",
      "06-notes",
    ];

    const buildFinalisationForm = (
      steps: { slug: string; status: StepStatus }[],
      status: boolean
    ): FormApiType => ({
      id: 0,
      status,
      formDefinition: {
        id: 0,
        slug: FINALISATION_FORM_SLUG,
        name: "finalisation",
        version: 1,
      },
      formSteps: steps.map((step, index) => ({
        id: index,
        status: step.status,
        stepDefinition: { id: index, slug: step.slug, label: step.slug },
      })),
    });

    it("rejette la validation d'un formulaire dont une étape n'est pas validée", async () => {
      const structure = await createStructure();

      await expect(
        updateOne({
          id: structure.id,
          forms: [
            buildFinalisationForm(
              [{ slug: "01-identification", status: StepStatus.NON_COMMENCE }],
              true
            ),
          ],
        })
      ).rejects.toThrow(/étapes doivent être validées/);
    });

    it("valide un formulaire quand toutes ses étapes sont validées", async () => {
      const structure = await createStructure();

      await updateOne({
        id: structure.id,
        forms: [
          buildFinalisationForm(
            FINALISATION_STEP_SLUGS.map((slug) => ({
              slug,
              status: StepStatus.VALIDE,
            })),
            true
          ),
        ],
      });

      const form = await prisma.form.findFirstOrThrow({
        where: { structureId: structure.id },
        select: { status: true },
      });
      expect(form.status).toBe(true);
    });
  });
});
