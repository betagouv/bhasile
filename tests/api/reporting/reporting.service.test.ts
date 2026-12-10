import { createGlobalIndicatorsValues } from "tests/test-utils/factories/reporting.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  editSupportContact,
  getGlobalIndicators,
  saveGlobalIndicators,
} from "@/app/api/reporting/reporting.service";
import { Prisma } from "@/generated/prisma/client";

const mockFindLatestGlobalIndicators = vi.fn();
const mockCreateGlobalIndicators = vi.fn();
const mockUpdateGlobalIndicators = vi.fn();
const mockFindSupportContact = vi.fn();
const mockUpdateSupportContact = vi.fn();

vi.mock("@/app/api/reporting/reporting.repository", () => ({
  findLatestGlobalIndicators: (...args: unknown[]) =>
    mockFindLatestGlobalIndicators(...args),
  createGlobalIndicators: (...args: unknown[]) =>
    mockCreateGlobalIndicators(...args),
  updateGlobalIndicators: (...args: unknown[]) =>
    mockUpdateGlobalIndicators(...args),
  findSupportContact: (...args: unknown[]) => mockFindSupportContact(...args),
  updateSupportContact: (...args: unknown[]) =>
    mockUpdateSupportContact(...args),
}));

describe("reporting.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renvoie des indicateurs globaux vides quand rien n'est saisi", async () => {
    mockFindLatestGlobalIndicators.mockResolvedValue(null);

    expect(await getGlobalIndicators()).toEqual({
      budgetAnnuel: null,
      notePriseEnMain: null,
      noteClarteInfos: null,
      noteFaciliteUtilisation: null,
      noteRobustesseTech: null,
      noteRemplacementExcel: null,
      noteGainTemps: null,
      noteAmeliorationPilotage: null,
    });
  });

  it("convertit le budget annuel en nombre", async () => {
    mockFindLatestGlobalIndicators.mockResolvedValue({
      id: 4,
      budget_annuel: new Prisma.Decimal("450000.50"),
      note_prise_en_main: 7.5,
    });

    expect(await getGlobalIndicators()).toMatchObject({
      budgetAnnuel: 450000.5,
      notePriseEnMain: 7.5,
      noteClarteInfos: null,
    });
  });

  it("met à jour la dernière ligne d'indicateurs globaux", async () => {
    mockFindLatestGlobalIndicators.mockResolvedValue({ id: 4 });

    await saveGlobalIndicators(createGlobalIndicatorsValues());

    expect(mockUpdateGlobalIndicators).toHaveBeenCalledWith(
      4,
      expect.objectContaining({
        budget_annuel: 450000,
        note_prise_en_main: 7.5,
        note_amelioration_pilotage: null,
      })
    );
    expect(mockCreateGlobalIndicators).not.toHaveBeenCalled();
  });

  it("crée la ligne d'indicateurs globaux quand la table est vide", async () => {
    mockFindLatestGlobalIndicators.mockResolvedValue(null);

    await saveGlobalIndicators(createGlobalIndicatorsValues());

    expect(mockCreateGlobalIndicators).toHaveBeenCalledWith(
      expect.objectContaining({ budget_annuel: 450000 })
    );
    expect(mockUpdateGlobalIndicators).not.toHaveBeenCalled();
  });

  it("rejette la modification d'un mois de support introuvable", async () => {
    mockFindSupportContact.mockResolvedValue(null);

    await expect(
      editSupportContact(3, { phoneCallsCount: 2, emailsCount: 5, notes: null })
    ).rejects.toMatchObject({
      message: "Mois de support introuvable",
      status: 404,
    });
    expect(mockUpdateSupportContact).not.toHaveBeenCalled();
  });

  it("met à jour un mois de support", async () => {
    mockFindSupportContact.mockResolvedValue({ id: 3 });

    await editSupportContact(3, {
      phoneCallsCount: 2,
      emailsCount: 5,
      notes: "Relance campagne",
    });

    expect(mockUpdateSupportContact).toHaveBeenCalledWith(3, {
      phone_calls_count: 2,
      emails_count: 5,
      notes: "Relance campagne",
    });
  });
});
