import prisma from "@/lib/prisma";
import { OperateurGrantApiWrite } from "@/schemas/api/operateur-user.schema";

import { operateurOrUnassignedAccountWhere } from "../users/user.db.type";
import { operateurUserSelect } from "./operateur-user.db.type";

export const findOperateurUsers = () =>
  prisma.user.findMany({
    where: operateurOrUnassignedAccountWhere,
    select: operateurUserSelect,
  });

export const findOperateurUserById = (id: number) =>
  prisma.user.findFirst({
    where: { id, ...operateurOrUnassignedAccountWhere },
    select: operateurUserSelect,
  });

export const createOperateurUser = (
  email: string,
  operateurId: number,
  grants: OperateurGrantApiWrite[]
) =>
  prisma.user.create({
    data: {
      email,
      operateurId,
      isActivated: true,
      grants: { createMany: { data: grants } },
    },
    select: { id: true },
  });

export const resetOperateurUserToContact = (id: number) =>
  prisma.$transaction([
    prisma.grant.deleteMany({ where: { userId: id } }),
    prisma.user.update({
      where: { id },
      data: { operateurId: null, isActivated: false, deactivatedAt: null },
    }),
  ]);

export const activateOperateurUser = (
  id: number,
  operateurId: number,
  grants: OperateurGrantApiWrite[]
) =>
  prisma.$transaction([
    prisma.grant.deleteMany({ where: { userId: id } }),
    prisma.user.update({
      where: { id },
      data: {
        operateurId,
        isActivated: true,
        deactivatedAt: null,
        grants: { createMany: { data: grants } },
      },
    }),
  ]);
