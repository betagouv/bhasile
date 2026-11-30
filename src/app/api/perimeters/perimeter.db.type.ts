import type { Prisma } from "@/generated/prisma/client";

export const perimeterSelect = {
  id: true,
  name: true,
  grants: {
    orderBy: { id: "asc" },
    select: {
      scope: true,
      regionId: true,
      departementNumero: true,
      region: {
        select: { name: true, departements: { select: { numero: true } } },
      },
      departement: { select: { name: true } },
    },
  },
} as const;

export type PerimeterDbRead = Prisma.PerimeterGetPayload<{
  select: typeof perimeterSelect;
}>;
