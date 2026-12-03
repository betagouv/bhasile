import { z } from "zod";

export const unassignedAccountApiUpdateSchema = z.object({
  status: z.literal("DEACTIVATED"),
});

export type UnassignedAccountApiUpdate = z.infer<
  typeof unassignedAccountApiUpdateSchema
>;
