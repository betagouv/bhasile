import prisma from "@/lib/prisma";

export const findDepartements = () =>
  prisma.departement.findMany({
    orderBy: { numero: "asc" },
    select: { numero: true, name: true },
  });
