import {
  GlobalIndicatorsApiRead,
  SupportContactApiRead,
} from "@/schemas/api/reporting.schema";

export const createGlobalIndicatorsValues = (
  overrides: Partial<GlobalIndicatorsApiRead> = {}
): GlobalIndicatorsApiRead => ({
  budgetAnnuel: 450000,
  notePriseEnMain: 7.5,
  noteClarteInfos: 8,
  noteFaciliteUtilisation: 7.2,
  noteRobustesseTech: 6.8,
  noteRemplacementExcel: 9,
  noteGainTemps: 8.4,
  noteAmeliorationPilotage: null,
  ...overrides,
});

export const createSupportContactApiRead = (
  overrides: Partial<SupportContactApiRead> = {}
): SupportContactApiRead => ({
  id: 1,
  month: new Date("2026-11-30T12:00:00.000Z"),
  phoneCallsCount: null,
  emailsCount: null,
  notes: null,
  ...overrides,
});
