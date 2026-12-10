import { z } from "zod";

import { zSafeNumberNullish } from "@/app/utils/zodCustomFields";

export const NOTE_MAX = 10;
const BUDGET_MAX = 1_000_000_000;
const NOTE_RANGE_ERROR = `La note doit être comprise entre 0 et ${NOTE_MAX}`;

const noteSchema = zSafeNumberNullish(
  z
    .number()
    .min(0, { error: NOTE_RANGE_ERROR })
    .max(NOTE_MAX, { error: NOTE_RANGE_ERROR })
    .multipleOf(0.1, { error: "La note ne peut avoir qu’une décimale" })
);

const countSchema = zSafeNumberNullish(
  z
    .number()
    .int({ error: "Le nombre doit être entier" })
    .min(0, { error: "Le nombre doit être positif" })
);

export const globalIndicatorsApiWriteSchema = z.object({
  budgetAnnuel: zSafeNumberNullish(
    z
      .number()
      .min(0, { error: "Le budget doit être positif" })
      .max(BUDGET_MAX, { error: "Le budget doit être inférieur à 1 Md€" })
  ),
  notePriseEnMain: noteSchema,
  noteClarteInfos: noteSchema,
  noteFaciliteUtilisation: noteSchema,
  noteRobustesseTech: noteSchema,
  noteRemplacementExcel: noteSchema,
  noteGainTemps: noteSchema,
  noteAmeliorationPilotage: noteSchema,
});

export type GlobalIndicatorsApiWrite = z.infer<
  typeof globalIndicatorsApiWriteSchema
>;

export type GlobalIndicatorsApiRead = Record<
  keyof GlobalIndicatorsApiWrite,
  number | null
>;

export const supportContactApiWriteSchema = z.object({
  phoneCallsCount: countSchema,
  emailsCount: countSchema,
  notes: z
    .string()
    .trim()
    .nullish()
    .transform((notes) => notes || null),
});

export type SupportContactApiWrite = z.infer<
  typeof supportContactApiWriteSchema
>;

export type SupportContactApiRead = {
  id: number;
  month: Date;
  phoneCallsCount: number | null;
  emailsCount: number | null;
  notes: string | null;
};
