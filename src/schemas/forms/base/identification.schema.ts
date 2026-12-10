import z from "zod";

import { frenchDateToISO } from "@/app/utils/zodCustomFields";
import { contactSchema } from "@/schemas/forms/base/contact.schema";
import { PublicType } from "@/types/structure.type";

import { operateurSchema } from "./operateur.schema";
import { structureBaseSchema } from "./structure.base.schema";

const baseIdentificationSchema = structureBaseSchema.extend({
  operateur: operateurSchema,
  creationDate: frenchDateToISO(),
  public: z.enum(PublicType),
});

export const identificationSchema = structureBaseSchema.and(
  baseIdentificationSchema
);

export const identificationContactsSchema = z.object({
  contacts: z.array(z.union([contactSchema, contactSchema.optional()])),
});

export const identificationSchemaWithContacts = identificationSchema.and(
  identificationContactsSchema
);

export const identificationSchemaWithContactsAutoSaveSchema =
  structureBaseSchema
    .partial()
    .and(baseIdentificationSchema.partial())
    .and(
      z
        .object({
          contacts: z.array(z.union([contactSchema, contactSchema.optional()])),
        })
        .partial()
    );

export type IdentificationWithContactsFormValues = z.infer<
  typeof identificationSchemaWithContacts
>;
