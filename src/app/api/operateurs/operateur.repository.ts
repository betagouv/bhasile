import { normalizeAccents } from "@/app/utils/string.util";
import { Operateur } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { OperateurApiWrite } from "@/schemas/api/operateur.schema";

import { createOrUpdateActesAdministratifs } from "../actes-administratifs/acte-administratif.repository";
import { createOrUpdateContacts } from "../contacts/contact.repository";
import { assertFilesCanBeAttached } from "../files/file.repository";
import { assertFilesCanBeAttachedToEntity } from "../files/file.service";
import {
  OperateurDbDetail,
  OperateurListRow,
  operateurListSelect,
  OperateurSuggestionRow,
  operateurSuggestionSelect,
} from "./operateur.db.type";

export const findBySearchTerm = async (
  searchTerm: string | null
): Promise<OperateurSuggestionRow[]> => {
  const operateurs = await prisma.operateur.findMany({
    where: {
      OR: [
        { structures: { some: {} } },
        { filiales: { some: { structures: { some: {} } } } },
      ],
    },
    select: operateurSuggestionSelect,
  });
  if (!searchTerm) {
    return operateurs;
  }
  return operateurs.filter((operateur) =>
    normalizeAccents(operateur.name).includes(normalizeAccents(searchTerm))
  );
};

export const findOperateurFiliales = async (
  parentIds: number[]
): Promise<{ id: number }[]> => {
  if (parentIds.length === 0) {
    return [];
  }
  return prisma.operateur.findMany({
    where: { parentId: { in: parentIds } },
    select: { id: true },
  });
};

export const findOperateurFamille = async (
  operateurId: number
): Promise<{ id: number }[]> => {
  return prisma.operateur.findMany({
    where: {
      OR: [
        { id: operateurId },
        { parentId: operateurId },
        { filiales: { some: { id: operateurId } } },
      ],
    },
    select: { id: true },
  });
};

export const findAllOperateurs = (): Promise<OperateurListRow[]> =>
  prisma.operateur.findMany({ select: operateurListSelect });

export const findOperateurId = (id: number) =>
  prisma.operateur.findUnique({ where: { id }, select: { id: true } });

export const findOne = async (
  id: number
): Promise<OperateurDbDetail | null> => {
  return prisma.operateur.findFirst({
    where: { id },
    include: {
      contacts: true,
      actesAdministratifs: {
        include: { fileUploads: true },
      },
      logo: true,
      filiales: { select: { name: true }, orderBy: { name: "asc" } },
    },
  });
};

export const updateOne = async (
  operateur: OperateurApiWrite
): Promise<Operateur> => {
  const { actesAdministratifs, contacts, logo, ...operateurFields } = operateur;

  return prisma.$transaction(async (tx) => {
    await assertFilesCanBeAttachedToEntity(tx, logo ? [logo] : [], {
      operateurId: operateur.id,
    });
    if (logo) {
      await assertFilesCanBeAttached(tx, [logo.key]);
    }
    const updated = await tx.operateur.update({
      where: { id: operateur.id },
      data: {
        ...operateurFields,
        ...(logo && { logo: { connect: { key: logo.key } } }),
      },
    });

    await createOrUpdateActesAdministratifs(tx, actesAdministratifs, {
      operateurId: operateur.id,
    });

    await createOrUpdateContacts(tx, contacts, {
      operateurId: operateur.id,
    });

    return updated;
  });
};
