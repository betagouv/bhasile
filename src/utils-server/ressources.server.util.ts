import { getFaqDocuments } from "@/app/api/faq/documents/faq-document.service";
import { getDownloadLink } from "@/app/api/files/file.service";
import { buildFilesBlocks } from "@/app/utils/ressources.util";
import { readS3File } from "@/lib/minio";
import { FilesBlock, LinkedFaqDocument } from "@/types/ressources.type";

const SUGGESTIONS_FILE = "ressources/_suggestions.md";

export const readFilesBlocks = async (): Promise<FilesBlock[]> =>
  buildFilesBlocks(await readLinkedFaqDocuments());

export const readLinkedFaqDocuments = async (): Promise<
  LinkedFaqDocument[]
> => {
  const faqDocuments = await getFaqDocuments();

  const linkedFaqDocuments = await Promise.all(
    faqDocuments.map(async (faqDocument) => ({
      ...faqDocument,
      href: faqDocument.fileUpload
        ? await getDownloadLink(
            process.env.S3_BUCKET_NAME!,
            faqDocument.fileUpload.key
          )
        : faqDocument.url,
    }))
  );

  return linkedFaqDocuments.filter(
    (faqDocument): faqDocument is LinkedFaqDocument => faqDocument.href !== null
  );
};

export const readSuggestions = async (): Promise<string[]> => {
  if (!process.env.DOCS_BUCKET_NAME) {
    throw new Error("Impossible de lire les fichiers ressources");
  }
  let content: string;
  try {
    content = await readS3File(SUGGESTIONS_FILE, process.env.DOCS_BUCKET_NAME!);
  } catch (error) {
    console.error("Suggestions de recherche ignorées :", error);
    return [];
  }

  return content
    .split("\n")
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2).trim());
};
