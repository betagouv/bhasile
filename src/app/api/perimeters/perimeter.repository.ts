import { AccessRole } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";
import { PerimeterApiCreate } from "@/schemas/api/perimeter.schema";

import { perimeterSelect } from "./perimeter.db.type";

export const findPerimeters = () =>
  prisma.perimeter.findMany({
    orderBy: { name: "asc" },
    select: perimeterSelect,
  });

export const findPerimeterIdByName = (name: string) =>
  prisma.perimeter.findUnique({ where: { name }, select: { id: true } });

export const findPerimeterById = (id: number) =>
  prisma.perimeter.findUnique({
    where: { id },
    select: { id: true, name: true },
  });

export const createPerimeter = (
  { name, ...zone }: PerimeterApiCreate,
  role: AccessRole
) =>
  prisma.perimeter.create({
    data: {
      name,
      grants: { create: { role, ...zone } },
    },
    select: { id: true },
  });
