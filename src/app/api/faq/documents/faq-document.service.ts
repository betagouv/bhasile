import { removeStoredFile } from "@/app/api/files/file.service";
import { DomainError } from "@/app/utils/domain-error.util";
import {
  FaqDocumentApiRead,
  FaqDocumentApiWrite,
} from "@/schemas/api/faq-document.schema";

import { faqDocumentNotFound } from "../faq.util";
import {
  createFaqDocument,
  deleteFaqDocument,
  findFaqDocument,
  findFaqDocuments,
  findUnattachedFile,
} from "./faq-document.repository";

export const getFaqDocuments = (): Promise<FaqDocumentApiRead[]> =>
  findFaqDocuments();

export const addFaqDocument = async (
  input: FaqDocumentApiWrite
): Promise<void> => {
  const fileKey = input.fileUpload?.key;
  if (fileKey && !(await findUnattachedFile(fileKey))) {
    throw new DomainError("Ce fichier ne peut pas être rattaché", 422);
  }
  await createFaqDocument(input);
};

export const removeFaqDocument = async (id: number): Promise<void> => {
  const faqDocument = await findFaqDocument(id);
  if (!faqDocument) {
    throw faqDocumentNotFound();
  }
  if (faqDocument.fileUpload) {
    await removeStoredFile(faqDocument.fileUpload.key);
  }
  await deleteFaqDocument(id);
};
