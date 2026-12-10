import { getFaqDocuments } from "@/app/api/faq/documents/faq-document.service";
import { getDownloadLink } from "@/app/api/files/file.service";
import { buildFilesBlocks } from "@/app/utils/ressources.util";
import { FilesBlock, LinkedFaqDocument } from "@/types/ressources.type";

export const readFilesBlocks = async (): Promise<FilesBlock[]> => {
  try {
    return buildFilesBlocks(await readLinkedFaqDocuments());
  } catch (error) {
    console.error("Documents de la FAQ ignorés :", error);
    return [];
  }
};

export const readLinkedFaqDocuments = async (): Promise<LinkedFaqDocument[]> =>
  Promise.all(
    (await getFaqDocuments()).map(async (faqDocument) => ({
      ...faqDocument,
      href: faqDocument.fileUpload
        ? await getDownloadLink(
            process.env.S3_BUCKET_NAME!,
            faqDocument.fileUpload.key,
            faqDocument.fileUpload.originalName
          )
        : faqDocument.url!,
    }))
  );
