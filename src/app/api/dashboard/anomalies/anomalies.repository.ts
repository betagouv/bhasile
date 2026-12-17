import { includedStructureWhere } from "@/app/api/structures/structure.db.type";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

import { anomalieStructureSelect } from "./anomalies.db.type";

export const findAnomalieStructures = (
  readableStructureWhere: Prisma.StructureWhereInput
) =>
  prisma.structure.findMany({
    where: { AND: [includedStructureWhere, readableStructureWhere] },
    select: anomalieStructureSelect,
  });
