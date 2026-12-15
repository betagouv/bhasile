import { ApiTokenName } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";

export const findApiTokens = () =>
  prisma.apiToken.findMany({
    include: { updatedBy: { select: { name: true, email: true } } },
  });

export const findApiToken = (name: ApiTokenName) =>
  prisma.apiToken.findUnique({ where: { name } });

export const upsertApiToken = (name: ApiTokenName, data: ApiTokenData) =>
  prisma.apiToken.upsert({
    where: { name },
    create: { name, ...data },
    update: data,
  });

export const deleteApiToken = (name: ApiTokenName) =>
  prisma.apiToken.deleteMany({ where: { name } });

type ApiTokenData = {
  encryptedValue: string;
  last4: string;
  expiresAt: Date | null;
  updatedById: number;
};
