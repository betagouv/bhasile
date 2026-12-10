import { Prisma } from "@/generated/prisma/client";
import { manageableAccountWhere } from "@/lib/casl/admin.ability";

export const grantSelect = {
  role: true,
  scope: true,
  region: {
    select: {
      id: true,
      name: true,
      departements: { select: { numero: true } },
    },
  },
  departement: { select: { numero: true, name: true, regionId: true } },
  structure: { select: { id: true, codeBhasile: true } },
} satisfies Prisma.GrantSelect;

export const perimeterSelect = {
  name: true,
  grants: { select: grantSelect },
} satisfies Prisma.PerimeterSelect;

export const userWithGrantsSelect = {
  id: true,
  operateurId: true,
  isSuperAdmin: true,
  isActivated: true,
  deactivatedAt: true,
  grants: { select: grantSelect },
  perimeter: { select: perimeterSelect },
} satisfies Prisma.UserSelect;

export type GrantDb = Prisma.GrantGetPayload<{
  select: typeof grantSelect;
}>;

export type PerimeterDb = Prisma.PerimeterGetPayload<{
  select: typeof perimeterSelect;
}>;

export type UserWithGrants = Prisma.UserGetPayload<{
  select: typeof userWithGrantsSelect;
}>;

export const unassignedAccountWhere = {
  ...manageableAccountWhere,
  isActivated: false,
  operateurId: null,
  perimeterId: null,
} satisfies Prisma.UserWhereInput;

export const unassignedPendingAccountWhere = {
  ...unassignedAccountWhere,
  deactivatedAt: null,
} satisfies Prisma.UserWhereInput;

export const agentAccountWhere = {
  ...manageableAccountWhere,
  operateurId: null,
  NOT: { isActivated: false, perimeterId: null },
} satisfies Prisma.UserWhereInput;

export const operateurAccountWhere = {
  ...manageableAccountWhere,
  operateurId: { not: null },
} satisfies Prisma.UserWhereInput;

export const operateurOrUnassignedAccountWhere = {
  OR: [operateurAccountWhere, unassignedAccountWhere],
} satisfies Prisma.UserWhereInput;

export const pendingAccountSelect = {
  id: true,
  email: true,
  name: true,
  isActivated: true,
  deactivatedAt: true,
  lastConnection: true,
} satisfies Prisma.UserSelect;

export type PendingAccountDbRead = Prisma.UserGetPayload<{
  select: typeof pendingAccountSelect;
}>;
