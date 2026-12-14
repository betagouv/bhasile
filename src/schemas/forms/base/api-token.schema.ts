import { z } from "zod";

import { apiTokenApiWriteSchema } from "@/schemas/api/api-token.schema";

export const apiTokenFormSchema = apiTokenApiWriteSchema.extend({
  expiresAt: apiTokenApiWriteSchema.shape.expiresAt.or(z.literal("")),
});

export type ApiTokenFormValues = z.infer<typeof apiTokenFormSchema>;
