import { AccessRole } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";
import { PerimeterApiCreate } from "@/schemas/api/perimeter.schema";

export const findPerimeters = () =>
  prisma.perimeter.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      grants: {
        orderBy: { id: "asc" },
        select: {
          scope: true,
          regionId: true,
          departementNumero: true,
          region: { select: { name: true } },
          departement: { select: { name: true } },
        },
      },
    },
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
