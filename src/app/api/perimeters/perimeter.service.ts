import { findDepartements } from "@/app/api/departements/departement.repository";
import { findRegions } from "@/app/api/regions/region.repository";
import { createPerimeterCreationEvent } from "@/app/api/user-actions/user-action.service";
import { DomainError } from "@/app/utils/domain-error.util";
import { AccessRole, GrantScope } from "@/generated/prisma/enums";
import { PerimeterApiCreate } from "@/schemas/api/perimeter.schema";
import { PerimeterApiRead, ZoneOption } from "@/types/agent.type";

import {
  createPerimeter,
  findPerimeterById,
  findPerimeterIdByName,
  findPerimeters,
} from "./perimeter.repository";
import { toPerimeterApiRead } from "./perimeter.util";

export const getPerimeters = async (): Promise<PerimeterApiRead[]> =>
  (await findPerimeters()).map(toPerimeterApiRead);

export const getZoneOptions = async (): Promise<ZoneOption[]> => {
  const [departements, regions] = await Promise.all([
    findDepartements(),
    findRegions(),
  ]);
  return [
    ...departements.map(({ numero, name }) => ({
      scope: GrantScope.DEPARTEMENT,
      id: numero,
      name,
    })),
    ...regions.map(({ id, name, departements }) => ({
      scope: GrantScope.REGION,
      id: String(id),
      name,
      departementNumeros: departements.map(({ numero }) => numero),
    })),
  ];
};

export const addPerimeter = async (
  input: PerimeterApiCreate,
  method: string
): Promise<{ id: number }> => {
  if (await findPerimeterIdByName(input.name)) {
    throw new DomainError(`Un périmètre s’appelle déjà « ${input.name} »`, 409);
  }
  const perimeter = await createPerimeter(input, AccessRole.ADMIN);

  createPerimeterCreationEvent(method, {
    perimeterId: String(perimeter.id),
    name: input.name,
  });
  return perimeter;
};

export const getPerimeterOrThrow = async (id: number) => {
  const perimeter = await findPerimeterById(id);
  if (!perimeter) {
    throw new DomainError("Périmètre introuvable", 404);
  }
  return perimeter;
};
