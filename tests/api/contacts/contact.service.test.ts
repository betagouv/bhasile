import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getContactStructureIds,
  getContactStructuresByEmail,
} from "@/app/api/contacts/contact.service";
import { FINALISATION_FORM_SLUG } from "@/app/api/forms/form.constants";

const mockFindStructuresWithContactEmails = vi.fn();

vi.mock("@/app/api/contacts/contact.repository", () => ({
  findStructuresWithContactEmails: (...args: unknown[]) =>
    mockFindStructuresWithContactEmails(...args),
}));

vi.mock("@/app/utils/now.util", () => ({
  getNow: () => new Date("2026-10-27T00:00:00.000Z"),
}));

const buildVersion = (
  id: number,
  effectiveDate: string | null,
  emails: string[],
  nom: string | null = null
) => ({
  id,
  nom,
  effectiveDate: effectiveDate ? new Date(effectiveDate) : null,
  structureVersionTransformationId: null,
  structureVersionTransformation: null,
  contacts: emails.map((email) => ({ email })),
});

const finalisedForms = [
  { status: true, formDefinition: { slug: FINALISATION_FORM_SLUG } },
];

const buildStructure = (
  id: number,
  structureVersions: ReturnType<typeof buildVersion>[],
  forms = finalisedForms
) => ({
  id,
  codeBhasile: `PAR-${id}`,
  departementAdministratif: "75",
  operateur: { id: 4, name: "Adoma" },
  forms,
  structureVersions,
});

const contact = "contact@coallia.org";

describe("contact.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getContactStructureIds", () => {
    it("garde les structures finalisées dont la version affichée a le contact", async () => {
      mockFindStructuresWithContactEmails.mockResolvedValueOnce([
        buildStructure(1, [buildVersion(10, null, [contact])]),
      ]);

      expect(await getContactStructureIds(" Contact@Coallia.org ")).toEqual([
        1,
      ]);
      expect(mockFindStructuresWithContactEmails).toHaveBeenCalledWith([
        contact,
      ]);
    });

    it.each([
      [
        "dont le contact n'est plus dans la version affichée",
        buildStructure(2, [
          buildVersion(20, null, [contact]),
          buildVersion(21, "2026-01-01T00:00:00.000Z", []),
        ]),
      ],
      [
        "pas encore finalisée",
        buildStructure(
          3,
          [buildVersion(30, null, [contact])],
          [{ status: false, formDefinition: { slug: FINALISATION_FORM_SLUG } }]
        ),
      ],
    ])("écarte une structure %s", async (_, structure) => {
      mockFindStructuresWithContactEmails.mockResolvedValueOnce([structure]);

      expect(await getContactStructureIds(contact)).toEqual([]);
    });
  });

  describe("getContactStructuresByEmail", () => {
    it("donne, par contact, les structures de la version affichée une seule fois", async () => {
      mockFindStructuresWithContactEmails.mockResolvedValueOnce([
        buildStructure(1, [
          buildVersion(
            10,
            null,
            ["jules@adoma.fr", "jules@adoma.fr", "lea@adoma.fr"],
            "CADA"
          ),
        ]),
        buildStructure(2, [buildVersion(20, null, ["jules@adoma.fr"])]),
        buildStructure(3, [
          buildVersion(30, null, ["lea@adoma.fr"], "HUDA"),
          buildVersion(31, "2026-01-01T00:00:00.000Z", [], "HUDA"),
        ]),
      ]);

      const structures = await getContactStructuresByEmail([
        "jules@adoma.fr",
        "lea@adoma.fr",
      ]);

      expect(
        Object.fromEntries(
          [...structures].map(([email, list]) => [
            email,
            list.map(({ codeBhasile }) => codeBhasile),
          ])
        )
      ).toEqual({
        "jules@adoma.fr": ["PAR-1", "PAR-2"],
        "lea@adoma.fr": ["PAR-1"],
      });
    });
  });
});
