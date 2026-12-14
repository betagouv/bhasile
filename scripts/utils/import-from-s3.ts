import prisma from "@/lib/prisma";
import { importMonthSchema } from "@/schemas/api/import.schema";
import { ImportFile, ImportResult } from "@/types/import.type";
import { ImportRejectedError } from "@/utils-server/import.server.util";

import { loadXlsxBufferFromS3 } from "./xlsx-loader";

export const runImportFromS3 = async (
  importName: string,
  applyImport: (file: ImportFile) => Promise<ImportResult>
): Promise<void> => {
  const [xlsxLocation, month] = process.argv.slice(2);
  try {
    if (!xlsxLocation) {
      throw new Error(
        "Merci de fournir la clef S3 du fichier XLSX en argument."
      );
    }
    const bucketName = process.env.DOCS_BUCKET_NAME;
    if (!bucketName) {
      throw new Error(
        "DOCS_BUCKET_NAME doit être défini pour charger le fichier XLSX depuis S3."
      );
    }

    const file = {
      ...(await loadXlsxBufferFromS3(bucketName, xlsxLocation)),
      month: importMonthSchema.parse(month ?? null),
    };
    const { summary } = await applyImport(file);
    console.log(`✅ ${summary}`);
  } catch (error) {
    if (error instanceof ImportRejectedError) {
      error.errors.forEach(({ key, issues }) =>
        console.error(`- ${key} : ${issues.join(", ")}`)
      );
    }
    console.error(`❌ Erreur lors de l'import ${importName}`, error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};
