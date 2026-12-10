import { FaqCategoryApiUpdate } from "@/schemas/api/faq.schema";
import { FaqFormValues } from "@/schemas/forms/base/faq.schema";
import { sendJsonRequest } from "@/utils/api-request.util";

export const useFaq = () => {
  const addFaqItem = async (faqItem: FaqFormValues): Promise<void> => {
    await sendJsonRequest("/api/faq", "POST", faqItem);
  };

  const updateFaqItem = async (
    id: number,
    faqItem: FaqFormValues
  ): Promise<void> => {
    await sendJsonRequest(`/api/faq/${id}`, "PUT", faqItem);
  };

  const deleteFaqItem = async (id: number): Promise<void> => {
    await sendJsonRequest(`/api/faq/${id}`, "DELETE");
  };

  const renameFaqCategory = async (
    rename: FaqCategoryApiUpdate
  ): Promise<void> => {
    await sendJsonRequest("/api/faq/categories", "PUT", rename);
  };

  return { addFaqItem, updateFaqItem, deleteFaqItem, renameFaqCategory };
};
