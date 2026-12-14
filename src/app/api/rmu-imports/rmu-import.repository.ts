import prisma from "@/lib/prisma";

import { RmuRecord } from "./rmu-import.util";

export const findRmus = async (
  departementNumeros: string[],
  dates: Date[]
): Promise<Pick<RmuRecord, "departementNumero" | "date">[]> =>
  prisma.rmu.findMany({
    where: {
      departementNumero: { in: departementNumeros },
      date: { in: dates },
    },
    select: { departementNumero: true, date: true },
  });

export const saveRmuImport = async (rmus: RmuRecord[]): Promise<void> => {
  await prisma.$transaction(
    rmus.map(({ departementNumero, date, ...values }) =>
      prisma.rmu.upsert({
        where: { departementNumero_date: { departementNumero, date } },
        create: { departementNumero, date, ...values },
        update: values,
      })
    )
  );
};
