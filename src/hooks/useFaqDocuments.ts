import { FaqDocumentApiWrite } from "@/schemas/api/faq-document.schema";

import { sendFaqRequest } from "./useFaq";

export const useFaqDocuments = () => {
  const addFaqDocument = (faqDocument: FaqDocumentApiWrite): Promise<void> =>
    sendFaqRequest("/api/faq/documents", "POST", faqDocument);

  const deleteFaqDocument = (id: number): Promise<void> =>
    sendFaqRequest(`/api/faq/documents/${id}`, "DELETE");

  return { addFaqDocument, deleteFaqDocument };
};
