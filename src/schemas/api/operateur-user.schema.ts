import { z } from "zod";

import { AccessRole, GrantScope } from "@/generated/prisma/enums";

import { accountEmailSchema } from "./agent.schema";

const role = z.enum(AccessRole);

export const operateurGrantApiSchema = z.discriminatedUnion("scope", [
  z.object({ scope: z.literal(GrantScope.NATIONAL), role }),
  z.object({
    scope: z.literal(GrantScope.REGION),
    role,
    regionId: z.number().int().positive({ error: "La région est requise" }),
  }),
  z.object({
    scope: z.literal(GrantScope.DEPARTEMENT),
    role,
    departementNumero: z
      .string()
      .min(1, { error: "Le département est requis" }),
  }),
  z.object({
    scope: z.literal(GrantScope.STRUCTURE),
    role,
    structureId: z
      .number()
      .int()
      .positive({ error: "La structure est requise" }),
  }),
]);

export type OperateurGrantApiWrite = z.infer<typeof operateurGrantApiSchema>;

export const NO_GRANT_ERROR = "Au moins un accès est requis";

export const NO_OPERATEUR_ERROR = "L’opérateur est requis";

const operateurIdSchema = z
  .number({ error: NO_OPERATEUR_ERROR })
  .int()
  .positive({ error: NO_OPERATEUR_ERROR });

const grantsSchema = z
  .array(operateurGrantApiSchema)
  .min(1, { error: NO_GRANT_ERROR });

export const operateurUserApiCreateSchema = z.object({
  email: accountEmailSchema,
  operateurId: operateurIdSchema,
  grants: grantsSchema,
});

export type OperateurUserApiCreate = z.infer<
  typeof operateurUserApiCreateSchema
>;

export const operateurUserApiUpdateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("ACTIVATED"),
    operateurId: operateurIdSchema.optional(),
    grants: z.array(operateurGrantApiSchema),
  }),
  z.object({ status: z.literal("DEACTIVATED") }),
]);

export type OperateurUserApiUpdate = z.infer<
  typeof operateurUserApiUpdateSchema
>;
