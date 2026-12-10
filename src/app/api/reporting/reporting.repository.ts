import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

export const findLatestGlobalIndicators = () =>
  prisma.globalIndicators.findFirst({ orderBy: { updated_at: "desc" } });

export const createGlobalIndicators = (
  data: Prisma.GlobalIndicatorsCreateInput
) => prisma.globalIndicators.create({ data });

export const updateGlobalIndicators = (
  id: number,
  data: Prisma.GlobalIndicatorsUpdateInput
) => prisma.globalIndicators.update({ where: { id }, data });

export const findSupportContacts = () =>
  prisma.monthlySupportContact.findMany({ orderBy: { month: "desc" } });

export const findSupportContact = (id: number) =>
  prisma.monthlySupportContact.findUnique({
    where: { id },
    select: { id: true },
  });

export const updateSupportContact = (
  id: number,
  data: Prisma.MonthlySupportContactUpdateInput
) => prisma.monthlySupportContact.update({ where: { id }, data });
