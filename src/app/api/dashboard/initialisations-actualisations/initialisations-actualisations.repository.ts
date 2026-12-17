import { includedStructureWhere } from "@/app/api/structures/structure.db.type";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

import { dashboardStructureSelect } from "./initialisations-actualisations.db.type";

export const findDashboardStructures = (
  readableStructureWhere: Prisma.StructureWhereInput
) =>
  prisma.structure.findMany({
    where: { AND: [includedStructureWhere, readableStructureWhere] },
    select: dashboardStructureSelect,
  });

export const findFormDefinitionDeadline = (slug: string) =>
  prisma.formDefinition.findUnique({
    where: { slug },
    select: { deadline: true },
  });
