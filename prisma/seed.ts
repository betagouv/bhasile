import "dotenv/config";

import { fakerFR as faker } from "@faker-js/faker";

import { recomputeAllAnomalies } from "@/app/api/anomalies/anomalie.service";
import { mirrorLegacyPlacesToBaseVersions } from "@/app/api/structure-versions/structure-version.repository";
import { getCurrentYear } from "@/app/utils/now.util";
import { StructureType } from "@/types/structure.type";
import { getRegionFromDepartement } from "@/utils/region.util";

import { createPrismaClient, DATABASE_POOL_MAX } from "./client";
import { createFakeActivites } from "./seeders/activite.seed";
import { createAnnouncementsList } from "./seeders/announcement.seed";
import { createAntenneList } from "./seeders/antenne.seed";
import {
  getFakeTarifsJournaliersCibles,
  getFakeTauxEncadrementCibles,
} from "./seeders/cible-financiere.seed";
import { createFakeConversations } from "./seeders/conversation.seed";
import { createFakeCpoms } from "./seeders/cpom.seed";
import {
  SEEDABLE_DEPARTEMENT_NUMEROS,
  seedRegionsAndDepartements,
} from "./seeders/departements.seed";
import { createDnaList, createDnaStructures } from "./seeders/dna.seed";
import { createEvenementsIndesirablesGraves } from "./seeders/evenement-indesirable-grave.seed";
import { getFakeFaqDocuments, getFakeFaqItems } from "./seeders/faq.seed";
import { createFinessList } from "./seeders/finess.seed";
import {
  createFakeActualisationFormStepDefinition,
  createFakeFinalisationFormStepDefinition,
  createFakeFormActualisation,
  createFakeFormFinalisation,
  createFakeFormStructureVersionTransformationContraction,
  createFakeFormStructureVersionTransformationCreation,
  createFakeFormStructureVersionTransformationExtension,
  createFakeFormStructureVersionTransformationFermeture,
  createFakeFormTransformation,
  createFakeStructureVersionTransformationCreationFormStepDefinition,
  createFakeStructureVersionTransformationFermetureFormStepDefinition,
} from "./seeders/form.seed";
import {
  createFakeFiliale,
  createFakeOperateur,
} from "./seeders/operateur.seed";
import {
  getFakeGlobalIndicators,
  getFakeMonthlySupportContacts,
} from "./seeders/reporting.seed";
import { createFakeRmus } from "./seeders/rmu.seed";
import {
  buildStructureCreate,
  COLOCATED_COORDINATES,
  COLOCATED_STRUCTURES_COUNT,
  FormDefLookup,
  resolveCurrentVersionId,
  SeededStructure,
  SeedStructureParams,
} from "./seeders/structure-version.seed";
import { createFakeTarificationJournals } from "./seeders/tarification-journal.seed";
import {
  seedContactUsers,
  seedRolesAndAgents,
  TEST_USER_DEPARTEMENT,
  TEST_USER_STRUCTURES_COUNT,
} from "./seeders/user.seed";
import {
  generateAllBhasileCodes,
  getNextBhasileCode,
} from "./utils/code-bhasile.util";
import { convertToPrismaObject } from "./utils/common.util";
import { wipeTables } from "./utils/wipe";

// Le cache ne sert à rien et retient un plan par structure jusqu'à saturation (1000 par défaut) -> on l'annule.
const prisma = createPrismaClient({ queryPlanCacheMaxSize: 0 });

// Graine fixe : les tests repository tournent en CI sur ce jeu de données.
// Surcharger via FAKER_SEED pour rejouer un échec observé avec une autre graine.
faker.seed(Number(process.env.FAKER_SEED) || 20260804);

// Un create imbriqué tient une connexion : au-delà du pool, la file finit par expirer.
const STRUCTURE_BATCH_SIZE = DATABASE_POOL_MAX;
const STRUCTURE_LOG_STEP = 200;

const seedNumber = (number: number): number =>
  process.env.SMALL_SEED ? Math.floor(number / 10) : number;

const FINALISED_STRUCTURE_RATIO = 0.9;

// Part des structures initialisées ayant validé leur actualisation
const ACTUALISATION_VALIDATED_RATIO = 0.8;

// Au-delà de 65 535 paramètres Postgres refuse la requête : on découpe en amont
const CREATE_CHUNK_SIZE = 1000;

const chunkElementToSeed = <T>(rows: T[]): T[][] => {
  const chunks: T[][] = [];
  for (let start = 0; start < rows.length; start += CREATE_CHUNK_SIZE) {
    chunks.push(rows.slice(start, start + CREATE_CHUNK_SIZE));
  }
  return chunks;
};

// SEED_HEAP_LOG=1 pour log l'usage de la RAM par phase
// Usage : SEED_HEAP_LOG=1 yarn prasd
const logHeap = (phase: string): void => {
  if (!process.env.SEED_HEAP_LOG) {
    return;
  }
  const heapMb = Math.round(process.memoryUsage().heapUsed / 1e6);
  console.log(`   💾 Mémoire utilisée à la phase ${phase} : ${heapMb} Mo`);
};

async function seed(): Promise<void> {
  console.log("🗑️ Suppression des données existantes...");
  await wipeTables(prisma);

  await seedRegionsAndDepartements(prisma);

  console.log("📋 Création des FormDefinitions...");
  await prisma.formDefinition.create({
    data: createFakeFormTransformation(),
  });

  const formStructureVersionTransformationCreationDefinition =
    await prisma.formDefinition.create({
      data: createFakeFormStructureVersionTransformationCreation(),
    });
  await prisma.formStepDefinition.createMany({
    data: createFakeStructureVersionTransformationCreationFormStepDefinition(
      formStructureVersionTransformationCreationDefinition.id
    ),
  });
  const formStructureVersionTransformationExtensionDefinition =
    await prisma.formDefinition.create({
      data: createFakeFormStructureVersionTransformationExtension(),
    });
  await prisma.formStepDefinition.createMany({
    data: createFakeStructureVersionTransformationCreationFormStepDefinition(
      formStructureVersionTransformationExtensionDefinition.id
    ),
  });
  const formStructureVersionTransformationContractionDefinition =
    await prisma.formDefinition.create({
      data: createFakeFormStructureVersionTransformationContraction(),
    });
  await prisma.formStepDefinition.createMany({
    data: createFakeStructureVersionTransformationCreationFormStepDefinition(
      formStructureVersionTransformationContractionDefinition.id
    ),
  });
  const formStructureVersionTransformationFermetureDefinition =
    await prisma.formDefinition.create({
      data: createFakeFormStructureVersionTransformationFermeture(),
    });
  await prisma.formStepDefinition.createMany({
    data: createFakeStructureVersionTransformationFermetureFormStepDefinition(
      formStructureVersionTransformationFermetureDefinition.id
    ),
  });

  const formFinalisationDefinition = await prisma.formDefinition.create({
    data: createFakeFormFinalisation(),
  });

  const formFinalisationStepDefinitions =
    await prisma.formStepDefinition.createMany({
      data: createFakeFinalisationFormStepDefinition(
        formFinalisationDefinition.id
      ),
    });

  const stepDefinitions = await prisma.formStepDefinition.findMany({
    where: { formDefinitionId: formFinalisationDefinition.id },
    orderBy: { slug: "asc" },
    select: { id: true, slug: true },
  });

  console.log(
    `✅ ${formFinalisationStepDefinitions.count} FormStepDefinitions créées pour le formulaire finalisation`
  );

  // Campagne d'actualisation en cours sur la dernière année seedée.
  const actualisationFormDefinition = await prisma.formDefinition.create({
    data: createFakeFormActualisation(getCurrentYear()),
  });
  await prisma.formStepDefinition.createMany({
    data: createFakeActualisationFormStepDefinition(
      actualisationFormDefinition.id
    ),
  });
  const actualisationStepDefinitions = await prisma.formStepDefinition.findMany(
    {
      where: { formDefinitionId: actualisationFormDefinition.id },
      orderBy: { slug: "asc" },
      select: { id: true, slug: true },
    }
  );
  console.log(
    `📅 Campagne actualisation ${getCurrentYear()} ouverte jusqu'au 31/12`
  );

  const formDefinitions = await prisma.formDefinition.findMany({
    include: { stepsDefinition: { select: { id: true } } },
  });
  const formDefs: FormDefLookup = new Map(
    formDefinitions.map((definition) => [
      definition.slug,
      {
        id: definition.id,
        stepDefinitionIds: definition.stepsDefinition.map((step) => step.id),
      },
    ])
  );

  console.log("🚓 Création des données RMU...");
  await createFakeRmus(prisma);

  console.log("🔢 Génération des codes Bhasile par région...");
  const bhasileCodesMap = generateAllBhasileCodes(seedNumber(5000)); // Not all codes will be used
  console.log("✅ Codes Bhasile générés");
  logHeap("codes Bhasile");

  console.log("🏢 Création des opérateurs et de leurs filiales...");
  const operateurs: {
    id: number;
    name: string;
    filiale: { id: number; name: string } | null;
  }[] = [];
  for (let index = 0; index < 5; index++) {
    const operateur = await prisma.operateur.create({
      data: convertToPrismaObject(createFakeOperateur(index)),
      select: { id: true, name: true },
    });

    // Une seule filiale dans le jeu de données, portée par le premier opérateur.
    const filiale =
      index === 0
        ? await prisma.operateur.create({
            data: convertToPrismaObject(
              createFakeFiliale(operateur.id, operateur.name)
            ),
            select: { id: true, name: true },
          })
        : null;

    if (filiale) {
      console.log(`🏢 Filiale créée : ${filiale.name}`);
    }
    operateurs.push({ ...operateur, filiale });
  }

  console.log("🧑 Création des rôles et des utilisateurs test...");
  await seedRolesAndAgents(prisma);

  const randomDepartement = (): string =>
    faker.helpers.arrayElement(SEEDABLE_DEPARTEMENT_NUMEROS);

  const randomType = (): StructureType =>
    faker.helpers.arrayElement([
      StructureType.CADA,
      StructureType.HUDA,
      StructureType.CAES,
      StructureType.CPH,
    ]);

  const nextCodeBhasile = (departementAdministratif: string): string => {
    const region = getRegionFromDepartement(departementAdministratif);
    const code = region ? getNextBhasileCode(bhasileCodesMap, region) : null;
    if (!code) {
      throw new Error(
        `Code Bhasile indisponible pour le département ${departementAdministratif}`
      );
    }
    return code;
  };

  const now = new Date();
  const structureParams: SeedStructureParams[] = [];
  let colocatedLeft = COLOCATED_STRUCTURES_COUNT;

  for (const [operateurIndex, operateur] of operateurs.entries()) {
    const nonOfiiCount = faker.number.int({
      min: seedNumber(200),
      max: seedNumber(250),
    });
    const ofiiCount = faker.number.int({
      min: seedNumber(50),
      max: seedNumber(100),
    });

    console.log(
      `🏠 ${nonOfiiCount} structures et ${ofiiCount} structures OFII prévues pour ${operateur.name}`
    );

    for (let index = 0; index < nonOfiiCount + ofiiCount; index++) {
      const isTestUserStructure =
        operateurIndex === 0 && index < TEST_USER_STRUCTURES_COUNT;
      const ofii = index >= nonOfiiCount;
      const departementAdministratif = isTestUserStructure
        ? TEST_USER_DEPARTEMENT
        : randomDepartement();
      const codeBhasile = nextCodeBhasile(departementAdministratif);

      const colocated = !ofii && !isTestUserStructure && colocatedLeft > 0;
      if (colocated) {
        colocatedLeft--;
      }

      const filiale =
        !isTestUserStructure &&
        operateur.filiale &&
        faker.datatype.boolean({ probability: 0.2 })
          ? operateur.filiale
          : null;

      structureParams.push({
        operateurId: filiale?.id ?? operateur.id,
        codeBhasile,
        departementAdministratif,
        type: randomType(),
        ofii,
        isFinalised:
          isTestUserStructure ||
          faker.datatype.boolean({ probability: FINALISED_STRUCTURE_RATIO }),
        now,
        formDefs,
        finalisationFormDefId: formFinalisationDefinition.id,
        finalisationStepDefinitions: stepDefinitions,
        actualisationFormDefId: actualisationFormDefinition.id,
        actualisationStepDefinitions,
        // Campagne en cours : une minorité de structures a validé son actualisation.
        hasValidatedActualisation:
          !isTestUserStructure &&
          faker.datatype.boolean({
            probability: ACTUALISATION_VALIDATED_RATIO,
          }),
        coordinates: colocated ? COLOCATED_COORDINATES : undefined,
      });
    }
  }

  const seededStructures: SeededStructure[] = [];
  let lastLoggedTotal = 0;
  for (
    let start = 0;
    start < structureParams.length;
    start += STRUCTURE_BATCH_SIZE
  ) {
    const created = await Promise.all(
      structureParams.slice(start, start + STRUCTURE_BATCH_SIZE).map((params) =>
        prisma.structure.create({
          data: buildStructureCreate(params),
          select: {
            id: true,
            structureVersions: { select: { id: true, effectiveDate: true } },
          },
        })
      )
    );
    seededStructures.push(
      ...created.map((structure) => ({
        structureId: structure.id,
        currentVersionId: resolveCurrentVersionId(
          structure.structureVersions,
          now
        ),
      }))
    );
    if (seededStructures.length - lastLoggedTotal >= STRUCTURE_LOG_STEP) {
      lastLoggedTotal = seededStructures.length;
      console.log(
        `🏠 ${seededStructures.length}/${structureParams.length} structures créées`
      );
    }
  }
  console.log(`✅ ${seededStructures.length} structures créées avec versions`);
  logHeap("structures");

  await mirrorLegacyPlacesToBaseVersions(prisma);

  await seedContactUsers(
    prisma,
    seededStructures
      .slice(0, TEST_USER_STRUCTURES_COUNT)
      .map((seeded) => seeded.structureId)
  );

  await createFakeCpoms(prisma);
  logHeap("CPOM");

  console.log("💬 Création des échanges de tarification...");
  await createFakeConversations(prisma, getCurrentYear());

  console.log("💸 Création des journaux de tarification...");
  await createFakeTarificationJournals(prisma, getCurrentYear());

  console.log("📣 Seed des annonces");
  const announcementsToCreate = createAnnouncementsList();
  await prisma.announcement.createMany({ data: announcementsToCreate });
  console.log(`✅ ${announcementsToCreate.length} annonces créées`);
  logHeap("announcements");

  console.log("❓ Seed des questions de FAQ...");
  const faqItems = getFakeFaqItems();
  await prisma.faq.createMany({ data: faqItems });
  console.log(`✅ ${faqItems.length} questions de FAQ créées`);
  const faqDocuments = getFakeFaqDocuments();
  for (const faqDocument of faqDocuments) {
    await prisma.faqDocument.create({ data: faqDocument });
  }
  console.log(`✅ ${faqDocuments.length} documents de FAQ créés`);

  const tarifsJournaliersCibles = getFakeTarifsJournaliersCibles();
  await prisma.tarifJournalierCible.createMany({
    data: tarifsJournaliersCibles,
  });
  const tauxEncadrementCibles = getFakeTauxEncadrementCibles();
  await prisma.tauxEncadrementCible.createMany({ data: tauxEncadrementCibles });
  console.log(
    `✅ ${tarifsJournaliersCibles.length} tarifs journaliers cibles et ${tauxEncadrementCibles.length} taux d'encadrement cibles créés`
  );

  await prisma.globalIndicators.create({ data: getFakeGlobalIndicators() });
  const monthlySupportContacts = getFakeMonthlySupportContacts();
  await prisma.monthlySupportContact.createMany({
    data: monthlySupportContacts,
  });
  console.log(
    `✅ Indicateurs globaux et ${monthlySupportContacts.length} mois de contacts support créés`
  );
  logHeap("FAQ");

  console.log("🏥 Création et liaison des codes FINESS...");
  const finessList = createFinessList(
    seededStructures.map((seeded) => ({
      structureVersionId: seeded.currentVersionId,
    }))
  );
  const createdFinesses: { id: number; code: string }[] = [];
  for (const data of chunkElementToSeed(
    finessList.map((finess) => ({
      code: finess.code,
      createdAt: finess.createdAt,
      updatedAt: finess.updatedAt,
    }))
  )) {
    createdFinesses.push(
      ...(await prisma.finess.createManyAndReturn({
        data,
        select: { id: true, code: true },
      }))
    );
  }
  const finessIdByCode = new Map(
    createdFinesses.map((finess) => [finess.code, finess.id])
  );
  for (const data of chunkElementToSeed(
    finessList.map((finess) => ({
      finessId: finessIdByCode.get(finess.code)!,
      structureVersionId: finess.structureVersionId,
      description: finess.description,
    }))
  )) {
    await prisma.structureFiness.createMany({ data });
  }
  console.log(
    `✅ ${finessList.length} codes FINESS créés et autant de liens StructureFiness`
  );

  console.log("🧬 Création des codes DNA (1 à 3 par structure)...");
  const perVersionCounts = seededStructures.map((seeded) => ({
    structureVersionId: seeded.currentVersionId,
    count: faker.number.int({ min: 1, max: 3 }),
  }));
  const totalDnasNeeded = perVersionCounts.reduce(
    (acc, { count }) => acc + count,
    0
  );

  const numberOfUnusedDnas = 50;

  const allOperateurs = await prisma.operateur.findMany({
    select: { id: true },
  });
  const dnaList = createDnaList(totalDnasNeeded + numberOfUnusedDnas, {
    operateurIds: allOperateurs.map((operateur) => operateur.id),
    departementNumeros: SEEDABLE_DEPARTEMENT_NUMEROS,
  });
  const createdDnas: { id: number; code: string }[] = [];
  for (const data of chunkElementToSeed(dnaList)) {
    createdDnas.push(
      ...(await prisma.dna.createManyAndReturn({
        data,
        select: { id: true, code: true },
      }))
    );
  }
  console.log(`✅ ${dnaList.length} codes DNA créés`);
  logHeap("codes DNA");

  const dnaStructures = createDnaStructures({
    dnas: createdDnas,
    perVersionCounts,
  });
  for (const data of chunkElementToSeed(
    dnaStructures.map((dnaStructure) => ({
      dnaId: dnaStructure.dnaId,
      structureVersionId: dnaStructure.structureVersionId,
      description: dnaStructure.description,
    }))
  )) {
    await prisma.dnaStructure.createMany({ data });
  }
  console.log(`✅ ${dnaStructures.length} liens DnaStructure créés`);
  logHeap("liens DnaStructure");

  console.log("📊 Création des activités...");
  const activites = dnaStructures.flatMap(({ dnaCode }) =>
    createFakeActivites({ dnaCode })
  );
  for (const data of chunkElementToSeed(activites)) {
    await prisma.activite.createMany({ data });
  }
  console.log(`✅ ${activites.length} activités créées`);
  logHeap("activités");

  console.log("📊 Création des événements indésirables graves...");
  const dnaCodesByVersion = new Map<number, string[]>();
  for (const dnaStructure of dnaStructures) {
    const dnaCodes =
      dnaCodesByVersion.get(dnaStructure.structureVersionId) ?? [];
    dnaCodes.push(dnaStructure.dnaCode);
    dnaCodesByVersion.set(dnaStructure.structureVersionId, dnaCodes);
  }
  const evenementsIndesirablesGraves = createEvenementsIndesirablesGraves(
    seededStructures.map((seeded) => ({
      dnaCodes: dnaCodesByVersion.get(seeded.currentVersionId) ?? [],
    }))
  );
  for (const data of chunkElementToSeed(evenementsIndesirablesGraves)) {
    await prisma.evenementIndesirableGrave.createMany({ data });
  }
  logHeap("EIG");

  console.log("📡 Création des antennes...");
  const antennes = createAntenneList(
    seededStructures.map((seeded) => ({
      structureVersionId: seeded.currentVersionId,
    }))
  );
  for (const data of chunkElementToSeed(antennes)) {
    await prisma.antenne.createMany({ data });
  }
  console.log(`✅ ${antennes.length} antennes créées`);
  logHeap("antennes");

  console.log("🔎 Recalcul des anomalies...");
  const structuresCount = await recomputeAllAnomalies();
  console.log(`✅ Anomalies recalculées pour ${structuresCount} structures`);
}

seed();
