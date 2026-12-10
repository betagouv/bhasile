import { z } from "zod";

import {
  faqApiWriteSchema,
  faqCategoryApiUpdateSchema,
} from "@/schemas/api/faq.schema";
import { faqDocumentApiWriteSchema } from "@/schemas/api/faq-document.schema";

export const faqFormSchema = faqApiWriteSchema;

export type FaqFormValues = z.infer<typeof faqFormSchema>;

export const faqCategoryFormSchema = faqCategoryApiUpdateSchema.pick({
  newCategory: true,
});

export type FaqCategoryFormValues = z.infer<typeof faqCategoryFormSchema>;

export const faqDocumentFormSchema = faqDocumentApiWriteSchema;

export type FaqDocumentFormValues = z.infer<typeof faqDocumentFormSchema>;
