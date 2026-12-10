import { z } from "zod";

import {
  globalIndicatorsApiWriteSchema,
  supportContactApiWriteSchema,
} from "@/schemas/api/reporting.schema";

export const globalIndicatorsFormSchema = globalIndicatorsApiWriteSchema;

export type GlobalIndicatorsFormValues = z.infer<
  typeof globalIndicatorsFormSchema
>;

export const supportContactFormSchema = supportContactApiWriteSchema;

export type SupportContactFormValues = z.infer<typeof supportContactFormSchema>;
