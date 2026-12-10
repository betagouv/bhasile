import z from "zod";

import { adresseAdministrativeSchema } from "@/schemas/forms/base/adresseAdministrative.schema";
import {
  identificationContactsSchema,
  identificationSchema,
} from "@/schemas/forms/base/identification.schema";

import { antennesSchema } from "../base/antenne.schema";
import { dnaStructuresSchema } from "../base/dna.schema";
import { structureFinessesSchema } from "../base/finess.schema";

export const modificationDescriptionWithoutContactsSchema = identificationSchema
  .and(dnaStructuresSchema)
  .and(structureFinessesSchema)
  .and(adresseAdministrativeSchema)
  .and(antennesSchema);

export const modificationDescriptionSchema =
  modificationDescriptionWithoutContactsSchema.and(
    identificationContactsSchema
  );

export type ModificationDescriptionFormValues = z.infer<
  typeof modificationDescriptionSchema
>;

export type ModificationDescriptionWithoutContactsFormValues = z.infer<
  typeof modificationDescriptionWithoutContactsSchema
>;
