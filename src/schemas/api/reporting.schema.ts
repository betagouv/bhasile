import { z } from "zod";

import {
  zSafeOneDecimalNoteNullish,
  zSafePositiveDecimalsNullish,
  zSafePositiveIntegerNullish,
} from "@/app/utils/zodCustomFields";

const NOTE_MAX = 10;

export const globalIndicatorsApiWriteSchema = z.object({
  budgetAnnuel: zSafePositiveDecimalsNullish(),
  notePriseEnMain: zSafeOneDecimalNoteNullish(NOTE_MAX),
  noteClarteInfos: zSafeOneDecimalNoteNullish(NOTE_MAX),
  noteFaciliteUtilisation: zSafeOneDecimalNoteNullish(NOTE_MAX),
  noteRobustesseTech: zSafeOneDecimalNoteNullish(NOTE_MAX),
  noteRemplacementExcel: zSafeOneDecimalNoteNullish(NOTE_MAX),
  noteGainTemps: zSafeOneDecimalNoteNullish(NOTE_MAX),
  noteAmeliorationPilotage: zSafeOneDecimalNoteNullish(NOTE_MAX),
});

export type GlobalIndicatorsApiWrite = z.infer<
  typeof globalIndicatorsApiWriteSchema
>;

export type GlobalIndicatorsApiWriteClient = z.input<
  typeof globalIndicatorsApiWriteSchema
>;

export type GlobalIndicatorsApiRead = Record<
  keyof GlobalIndicatorsApiWrite,
  number | null
>;

export const supportContactApiWriteSchema = z.object({
  phoneCallsCount: zSafePositiveIntegerNullish(),
  emailsCount: zSafePositiveIntegerNullish(),
  notes: z
    .string()
    .trim()
    .nullish()
    .transform((notes) => notes || null),
});

export type SupportContactApiWrite = z.infer<
  typeof supportContactApiWriteSchema
>;

export type SupportContactApiWriteClient = z.input<
  typeof supportContactApiWriteSchema
>;

export type SupportContactApiRead = {
  id: number;
  month: Date;
  phoneCallsCount: number | null;
  emailsCount: number | null;
  notes: string | null;
};
