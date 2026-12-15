import {
  createDepartementalAgent,
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { FileWithParents } from "@/app/api/files/file.db.type";
import { AccessRole } from "@/generated/prisma/client";
import {
  canContributeToStructure,
  canDeleteFile,
  canDoOnStructure,
  canUpdateStructure,
  canUpdateStructureFields,
  getStructurePageAction,
  type StructureAction,
} from "@/lib/casl";

const OPERATEUR_ID = 7;

const ownStructure = {
  id: 1,
  departementAdministratif: "29",
  operateurId: OPERATEUR_ID,
};

const otherOperateurStructure = {
  id: 2,
  departementAdministratif: "29",
  operateurId: 8,
};

const createOperateurUser = (role: AccessRole = AccessRole.EDITEUR) =>
  createSessionUser({
    operateurId: OPERATEUR_ID,
    grants: [createSessionGrant({ role, departementNumeros: ["29"] })],
  });

const BLOCK_ACTIONS: StructureAction[] = [
  "updateDescription",
  "updateAdresses",
  "updateTypePlaces",
];

describe("Permissions : écriture opérateur", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(BLOCK_ACTIONS)(
    "autorise un opérateur éditeur à %s sur une structure de son opérateur",
    (action) => {
      expect(
        canDoOnStructure(createOperateurUser(), action, ownStructure)
      ).toBe(true);
    }
  );

  it("donne à un binôme ADMIN les mêmes droits qu'un binôme EDITEUR", () => {
    const admin = createOperateurUser(AccessRole.ADMIN);

    expect(
      BLOCK_ACTIONS.every((action) =>
        canDoOnStructure(admin, action, ownStructure)
      )
    ).toBe(true);
  });

  it("refuse les documents financiers à un opérateur, même ADMIN", () => {
    expect(
      canDoOnStructure(
        createOperateurUser(AccessRole.ADMIN),
        "updateDocumentsFinanciers",
        ownStructure
      )
    ).toBe(false);
  });

  it("refuse à un opérateur éditeur la modification générique d'une structure", () => {
    expect(canUpdateStructure(createOperateurUser(), ownStructure)).toBe(false);
  });

  it("refuse à un opérateur éditeur une structure d'un autre opérateur", () => {
    expect(
      canContributeToStructure(createOperateurUser(), otherOperateurStructure)
    ).toBe(false);
  });

  it("refuse toute écriture à un opérateur lecteur", () => {
    expect(
      canContributeToStructure(
        createOperateurUser(AccessRole.LECTEUR),
        ownStructure
      )
    ).toBe(false);
  });

  it("refuse toute écriture aux opérateurs quand le flag d'ouverture est éteint", () => {
    vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "false");

    expect(canContributeToStructure(createOperateurUser(), ownStructure)).toBe(
      false
    );
  });

  it("refuse l'écriture quand le sujet n'a pas d'opérateur", () => {
    expect(
      canContributeToStructure(createOperateurUser(), {
        id: 1,
        departementAdministratif: "29",
      })
    ).toBe(false);
  });

  it("donne aussi les gestes par bloc à un agent éditeur", () => {
    const agent = createDepartementalAgent(["29"]);

    expect(
      [...BLOCK_ACTIONS, "updateDocumentsFinanciers" as const].every((action) =>
        canDoOnStructure(agent, action, otherOperateurStructure)
      )
    ).toBe(true);
  });
});

describe("Permissions : canUpdateStructureFields", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("autorise un opérateur éditeur à modifier les champs de la description, des adresses et des places", () => {
    expect(
      canUpdateStructureFields(createOperateurUser(), ownStructure, [
        "public",
        "adresseAdministrative",
        "antennes",
        "adresses",
        "structureTypologies",
      ])
    ).toBe(true);
  });

  it("refuse les documents financiers", () => {
    expect(
      canUpdateStructureFields(createOperateurUser(), ownStructure, [
        "documentsFinanciers",
      ])
    ).toBe(false);
  });

  it("refuse les contacts, qui donnent un droit de lecture à leurs emails", () => {
    expect(
      canUpdateStructureFields(createOperateurUser(), ownStructure, [
        "contacts",
      ])
    ).toBe(false);
  });

  it("refuse un champ hors de la liste ouverte aux opérateurs", () => {
    expect(
      canUpdateStructureFields(createOperateurUser(), ownStructure, [
        "public",
        "notes",
      ])
    ).toBe(false);
  });
});

describe("Permissions : lecture des adresses d'hébergement", () => {
  it("montre les adresses des structures de son opérateur à un opérateur lecteur", () => {
    expect(
      canDoOnStructure(
        createOperateurUser(AccessRole.LECTEUR),
        "readAdresses",
        ownStructure
      )
    ).toBe(true);
  });

  it("masque les adresses des structures d'un autre opérateur", () => {
    expect(
      canDoOnStructure(
        createOperateurUser(AccessRole.LECTEUR),
        "readAdresses",
        otherOperateurStructure
      )
    ).toBe(false);
  });

  it("masque les adresses hors du périmètre d'écriture d'un agent", () => {
    expect(
      canDoOnStructure(createDepartementalAgent(["13"]), "readAdresses", {
        id: 1,
        departementAdministratif: "29",
      })
    ).toBe(false);
  });
});

describe("Permissions : getStructurePageAction", () => {
  it("associe chaque page ouverte aux opérateurs à son geste", () => {
    expect(getStructurePageAction("modification", "adresses")).toBe(
      "updateAdresses"
    );
    expect(
      getStructurePageAction("actualisation", "02-documents-financiers")
    ).toBe("updateDocumentsFinanciers");
  });

  it("réserve aux agents les pages non listées", () => {
    expect(getStructurePageAction("modification", "notes")).toBe("update");
    expect(
      getStructurePageAction("actualisation", "04-actes-administratifs")
    ).toBe("update");
  });

  it("réserve aux agents les étapes de finalisation, même homonymes d'une étape d'actualisation ouverte", () => {
    expect(
      getStructurePageAction("finalisation", "02-documents-financiers")
    ).toBe("update");
  });
});

describe("Permissions : suppression d'un document financier par un opérateur", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const buildDocumentFinancierFile = (structure: object) =>
    ({
      acteAdministratifId: null,
      acteAdministratif: null,
      documentFinancierId: 1,
      documentFinancier: { structure },
      controleId: null,
      evaluationId: null,
      operateur: null,
    }) as unknown as FileWithParents;

  it("refuse à un opérateur éditeur de supprimer un document financier de sa structure", () => {
    expect(
      canDeleteFile(
        createOperateurUser(),
        buildDocumentFinancierFile(ownStructure)
      )
    ).toBe(false);
  });
});
