import { findUnattachedFileUpload } from "@/app/api/files/file.repository";
import prisma from "@/lib/prisma";
import { FaqDocumentApiWrite } from "@/schemas/api/faq-document.schema";

export const findFaqDocuments = () =>
  prisma.faqDocument.findMany({
    select: {
      id: true,
      block: true,
      tab: true,
      section: true,
      label: true,
      url: true,
      fileUpload: { select: { key: true, originalName: true, fileSize: true } },
    },
    orderBy: { label: "asc" },
  });

export const findFaqDocument = (id: number) =>
  prisma.faqDocument.findUnique({
    where: { id },
    select: { fileUpload: { select: { key: true } } },
  });

export const findUnattachedFile = (key: string) =>
  findUnattachedFileUpload(prisma, key);

export const createFaqDocument = ({
  fileUpload,
  ...data
}: FaqDocumentApiWrite) =>
  prisma.faqDocument.create({
    data: {
      ...data,
      fileUpload: fileUpload ? { connect: { key: fileUpload.key } } : undefined,
    },
  });

export const deleteFaqDocument = (id: number) =>
  prisma.faqDocument.delete({ where: { id } });
