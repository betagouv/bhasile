import type { Prisma } from "@/generated/prisma/client";

export const operateurUserSelect = {
  id: true,
  email: true,
  name: true,
  isActivated: true,
  deactivatedAt: true,
  lastConnection: true,
  operateur: { select: { id: true, name: true } },
  grants: {
    orderBy: { id: "asc" },
    select: {
      role: true,
      scope: true,
      regionId: true,
      departementNumero: true,
      structureId: true,
      region: {
        select: { name: true, departements: { select: { numero: true } } },
      },
      departement: { select: { name: true } },
      structure: {
        select: { codeBhasile: true, departementAdministratif: true },
      },
    },
  },
} as const;

export type OperateurUserDbRead = Prisma.UserGetPayload<{
  select: typeof operateurUserSelect;
}>;

export type OperateurGrantDbRead = OperateurUserDbRead["grants"][number];
