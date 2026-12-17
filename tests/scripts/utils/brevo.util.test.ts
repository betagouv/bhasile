import { toBrevoContact } from "scripts/utils/brevo.util";
import {
  createDepartementPerimeter,
  createGrantDb,
  createNationalPerimeter,
  createRegionPerimeter,
} from "tests/test-utils/factories/user-with-grants.factory";

import { AccessRole, GrantScope } from "@/generated/prisma/enums";

vi.mock("@/app/api/api-tokens/api-token.service", () => ({
  getRequiredApiTokenValue: vi.fn(),
}));

const baseUser = {
  email: "agent@dreets.gouv.fr",
  lastConnection: new Date("2026-09-15T08:30:00.000Z"),
  createdAt: new Date("2025-01-20T10:00:00.000Z"),
  isActivated: true,
  deactivatedAt: null,
  operateurId: null,
  operateur: null,
  grants: [],
  perimeter: createDepartementPerimeter("13", "Bouches-du-Rhône"),
};

const operateurUser = {
  ...baseUser,
  email: "contact@operateur.fr",
  operateurId: 7,
  operateur: { name: "Coallia" },
  perimeter: null,
  grants: [
    createGrantDb({
      role: AccessRole.LECTEUR,
      scope: GrantScope.DEPARTEMENT,
      departement: { numero: "75", name: "Paris", regionId: 11 },
    }),
  ],
};

describe("brevo util", () => {
  it("mappe un agent départemental sur les attributs Brevo", () => {
    // WHEN
    const contact = toBrevoContact(baseUser);

    // THEN
    expect(contact).toEqual({
      email: "agent@dreets.gouv.fr",
      attributes: {
        DEPARTEMENT: "13",
        STATUT: "Agent",
        PERIMETRE: "Bouches-du-Rhône",
        LAST_LOGIN: "2026-09-15",
        CREATION_COMPTE: "2025-01-20",
        ACTIVE_USER: true,
        NOM_OPERATEUR: "",
      },
    });
  });

  it("donne la région et ses départements pour un agent régional, sans la lecture nationale", () => {
    // WHEN
    const contact = toBrevoContact({
      ...baseUser,
      perimeter: createRegionPerimeter(),
    });

    // THEN
    expect(contact.attributes.PERIMETRE).toBe("Bretagne");
    expect(contact.attributes.DEPARTEMENT).toBe("22, 29, 35");
  });

  it("marque un agent national sans département", () => {
    // WHEN
    const contact = toBrevoContact({
      ...baseUser,
      perimeter: createNationalPerimeter(),
    });

    // THEN
    expect(contact.attributes.PERIMETRE).toBe("National");
    expect(contact.attributes.DEPARTEMENT).toBe("");
  });

  it("laisse la date de dernière connexion vide pour un utilisateur jamais connecté", () => {
    // WHEN
    const contact = toBrevoContact({ ...baseUser, lastConnection: null });

    // THEN
    expect(contact.attributes.LAST_LOGIN).toBe("");
  });

  it("laisse le périmètre vide pour un compte non activé", () => {
    // WHEN
    const contact = toBrevoContact({ ...baseUser, isActivated: false });

    // THEN
    expect(contact.attributes.PERIMETRE).toBe("");
    expect(contact.attributes.DEPARTEMENT).toBe("");
  });

  it("marque inactif un agent désactivé, sans changer son statut", () => {
    // WHEN
    const contact = toBrevoContact({
      ...baseUser,
      isActivated: false,
      deactivatedAt: new Date("2026-11-04T10:00:00.000Z"),
    });

    // THEN
    expect(contact.attributes.ACTIVE_USER).toBe(false);
    expect(contact.attributes.STATUT).toBe("Agent");
  });

  it("mappe un opérateur sur ses propres grants", () => {
    // WHEN
    const contact = toBrevoContact(operateurUser);

    // THEN
    expect(contact.attributes).toMatchObject({
      STATUT: "Opérateur",
      PERIMETRE: "Paris",
      DEPARTEMENT: "75",
      NOM_OPERATEUR: "Coallia",
    });
  });

  it("marque national un opérateur au grant national", () => {
    // WHEN
    const contact = toBrevoContact({
      ...operateurUser,
      grants: [createGrantDb({ scope: GrantScope.NATIONAL })],
    });

    // THEN
    expect(contact.attributes.PERIMETRE).toBe("National");
    expect(contact.attributes.DEPARTEMENT).toBe("");
  });

  it("mappe un contact sur les structures dont il est contact, même sans activation", () => {
    // WHEN
    const contact = toBrevoContact(
      { ...baseUser, isActivated: false, perimeter: null },
      [
        {
          id: 1,
          codeBhasile: "C-75-02",
          departementAdministratif: "75",
          operateur: { id: 7, name: "Coallia" },
        },
        {
          id: 2,
          codeBhasile: "C-75-01",
          departementAdministratif: "75",
          operateur: { id: 7, name: "Coallia" },
        },
      ]
    );

    // THEN
    expect(contact.attributes).toMatchObject({
      STATUT: "Contact",
      ACTIVE_USER: true,
      PERIMETRE: "C-75-01, C-75-02",
      DEPARTEMENT: "75",
      NOM_OPERATEUR: "Coallia",
    });
  });

  it("garde le statut d'un opérateur qui est aussi contact d'une structure", () => {
    // WHEN
    const contact = toBrevoContact(operateurUser, [
      {
        id: 1,
        codeBhasile: "C-13-01",
        departementAdministratif: "13",
        operateur: { id: 8, name: "Adoma" },
      },
    ]);

    // THEN
    expect(contact.attributes).toMatchObject({
      STATUT: "Opérateur",
      PERIMETRE: "Paris",
      NOM_OPERATEUR: "Coallia",
    });
  });

  it("marque inactif un contact désactivé, sans changer son statut", () => {
    // WHEN
    const contact = toBrevoContact(
      {
        ...baseUser,
        isActivated: false,
        deactivatedAt: new Date("2026-11-04T10:00:00.000Z"),
        perimeter: null,
      },
      [
        {
          id: 1,
          codeBhasile: "C-75-01",
          departementAdministratif: "75",
          operateur: { id: 7, name: "Coallia" },
        },
      ]
    );

    // THEN
    expect(contact.attributes).toMatchObject({
      STATUT: "Contact",
      ACTIVE_USER: false,
      PERIMETRE: "",
      DEPARTEMENT: "",
    });
  });

  it("marque inactif et sans statut un compte non rattaché qui n'est plus contact", () => {
    // WHEN
    const contact = toBrevoContact({
      ...baseUser,
      isActivated: false,
      perimeter: null,
    });

    // THEN
    expect(contact.attributes).toMatchObject({
      STATUT: "",
      ACTIVE_USER: false,
      PERIMETRE: "",
      DEPARTEMENT: "",
      NOM_OPERATEUR: "",
    });
  });
});
