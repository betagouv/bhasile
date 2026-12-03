import { z } from "zod";

export const pendingAccountApiUpdateSchema = z.object({
  status: z.literal("DEACTIVATED"),
});

export type PendingAccountApiUpdate = z.infer<
  typeof pendingAccountApiUpdateSchema
>;
