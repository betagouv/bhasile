import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getContactStructureIds,
  getContactStructuresByEmail,
} from "@/app/api/contacts/contact.service";
import { FINALISATION_FORM_SLUG } from "@/app/api/forms/form.constants";

const mockFindStructuresWithContactEmail = vi.fn();
const mockFindContactStructuresByEmails = vi.fn();

vi.mock("@/app/api/contacts/contact.repository", () => ({
  findStructuresWithContactEmail: (...args: unknown[]) =>
    mockFindStructuresWithContactEmail(...args),
  findContactStructuresByEmails: (...args: unknown[]) =>
    mockFindContactStructuresByEmails(...args),
}));

vi.mock("@/app/utils/now.util", () => ({
  getNow: () => new Date("2026-10-27T00:00:00.000Z"),
}));

const buildVersion = (
  id: number,
  effectiveDate: string | null,
  contactIds: number[]
) => ({
  id,
  effectiveDate: effectiveDate ? new Date(effectiveDate) : null,
  structureVersionTransformationId: null,
  structureVersionTransformation: null,
  contacts: contactIds.map((contactId) => ({ id: contactId })),
});

const finalisedForms = [
  { status: true, formDefinition: { slug: FINALISATION_FORM_SLUG } },
];

describe("getContactStructureIds", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("garde les structures finalisées dont la version affichée a le contact", async () => {
    mockFindStructuresWithContactEmail.mockResolvedValueOnce([
      {
        id: 1,
        forms: finalisedForms,
        structureVersions: [buildVersion(10, null, [100])],
      },
    ]);

    expect(await getContactStructureIds(" Contact@Coallia.org ")).toEqual([1]);
    expect(mockFindStructuresWithContactEmail).toHaveBeenCalledWith(
      "contact@coallia.org"
    );
  });

  it("écarte une structure dont le contact n'est plus dans la version affichée", async () => {
    mockFindStructuresWithContactEmail.mockResolvedValueOnce([
      {
        id: 2,
        forms: finalisedForms,
        structureVersions: [
          buildVersion(20, null, [200]),
          buildVersion(21, "2026-01-01T00:00:00.000Z", []),
        ],
      },
    ]);

    expect(await getContactStructureIds("contact@coallia.org")).toEqual([]);
  });

  it("écarte une structure pas encore finalisée", async () => {
    mockFindStructuresWithContactEmail.mockResolvedValueOnce([
      {
        id: 3,
        forms: [
          { status: false, formDefinition: { slug: FINALISATION_FORM_SLUG } },
        ],
        structureVersions: [buildVersion(30, null, [300])],
      },
    ]);

    expect(await getContactStructureIds("contact@coallia.org")).toEqual([]);
  });
});

describe("getContactStructuresByEmail", () => {
  it("donne les structures de chaque contact, une fois par structure", async () => {
    const version = (id: number, codeBhasile: string, nom: string | null) => ({
      nom,
      structure: { id, codeBhasile },
    });
    mockFindContactStructuresByEmails.mockResolvedValueOnce([
      {
        email: "jules@adoma.fr",
        structureVersion: version(1, "PAR-1", "CADA"),
      },
      {
        email: "jules@adoma.fr",
        structureVersion: version(1, "PAR-1", "CADA"),
      },
      { email: "jules@adoma.fr", structureVersion: version(2, "PAR-2", null) },
      { email: "lea@adoma.fr", structureVersion: version(3, "PAR-3", "HUDA") },
    ]);

    const structures = await getContactStructuresByEmail([
      "jules@adoma.fr",
      "lea@adoma.fr",
    ]);

    expect(Object.fromEntries(structures)).toEqual({
      "jules@adoma.fr": ["PAR-1 – CADA", "PAR-2"],
      "lea@adoma.fr": ["PAR-3 – HUDA"],
    });
  });
});
