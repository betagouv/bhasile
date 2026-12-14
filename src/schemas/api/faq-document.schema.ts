import { z } from "zod";

import { fileApiSchema } from "./file.schema";

const requiredText = (error: string) => z.string().trim().min(1, { error });

export const faqDocumentApiWriteSchema = z
  .object({
    block: requiredText("Le bloc est requis"),
    tab: requiredText("L’onglet est requis"),
    section: requiredText("La section est requise").nullable(),
    label: requiredText("Le libellé est requis"),
    url: z
      .httpUrl({
        error: "Saisissez un lien commençant par http:// ou https://",
      })
      .nullable(),
    fileUpload: fileApiSchema
      .pick({ key: true, originalName: true, fileSize: true })
      .nullable(),
  })
  .refine(({ url, fileUpload }) => (url === null) !== (fileUpload === null), {
    error: "Ajoutez un fichier ou un lien",
    path: ["fileUpload"],
  });

export type FaqDocumentApiWrite = z.infer<typeof faqDocumentApiWriteSchema>;

export type FaqDocumentApiRead = {
  id: number;
  block: string;
  tab: string;
  section: string | null;
  label: string;
  url: string | null;
  fileUpload: { key: string; originalName: string; fileSize: number } | null;
};
