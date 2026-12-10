import { findUnattachedFileUpload } from "@/app/api/files/file.repository";
import { deleteFile } from "@/app/api/files/file.service";
import { DomainError } from "@/app/utils/domain-error.util";
import { normalizeWords } from "@/app/utils/string.util";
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
} from "./faq-document.repository";

export const getFaqDocuments = (): Promise<FaqDocumentApiRead[]> =>
  findFaqDocuments();

export const addFaqDocument = async (
  input: FaqDocumentApiWrite
): Promise<void> => {
  const fileKey = input.fileUpload?.key;
  if (fileKey && !(await findUnattachedFileUpload(fileKey))) {
    throw new DomainError("Ce fichier ne peut pas être rattaché", 422);
  }
  await createFaqDocument(
    alignOnExistingNames(input, await findFaqDocuments())
  );
};

export const removeFaqDocument = async (id: number): Promise<void> => {
  const faqDocument = await findFaqDocument(id);
  if (!faqDocument) {
    throw faqDocumentNotFound();
  }
  await deleteFaqDocument(id);
  if (faqDocument.fileUpload) {
    await deleteFile(process.env.S3_BUCKET_NAME!, faqDocument.fileUpload.key);
  }
};

const alignOnExistingNames = (
  input: FaqDocumentApiWrite,
  faqDocuments: FaqDocumentApiRead[]
): FaqDocumentApiWrite => {
  const block = findSameName(
    faqDocuments.map((faqDocument) => faqDocument.block),
    input.block
  );
  const blockDocuments = faqDocuments.filter(
    (faqDocument) => faqDocument.block === block
  );
  const tab = findSameName(
    blockDocuments.map((faqDocument) => faqDocument.tab),
    input.tab
  );
  const section =
    input.section &&
    findSameName(
      blockDocuments.flatMap((faqDocument) =>
        faqDocument.tab === tab && faqDocument.section
          ? [faqDocument.section]
          : []
      ),
      input.section
    );

  return { ...input, block, tab, section };
};

const findSameName = (existingNames: string[], name: string): string =>
  existingNames.find(
    (existingName) => normalizeWords(existingName) === normalizeWords(name)
  ) ?? name;
