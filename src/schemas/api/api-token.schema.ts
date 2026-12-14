import { z } from "zod";

import { ApiTokenName } from "@/generated/prisma/enums";

export const apiTokenNameSchema = z.enum(ApiTokenName);

export const apiTokenApiWriteSchema = z.object({
  value: z.string().trim().min(1, { error: "Le token est requis" }),
  expiresAt: z.iso.date({ error: "Date invalide" }).nullish(),
});

export type ApiTokenApiWrite = z.infer<typeof apiTokenApiWriteSchema>;

export type ApiTokenApiRead = {
  name: ApiTokenName;
  label: string;
  source: ApiTokenSource;
  last4: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
  updatedByName: string | null;
};

export type ApiTokenSource = "database" | "environment" | "missing";
