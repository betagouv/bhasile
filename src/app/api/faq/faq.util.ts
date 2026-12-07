import { DomainError } from "@/app/utils/domain-error.util";
import { parseId } from "@/app/utils/string.util";

export const faqItemNotFound = (): DomainError =>
  new DomainError("Question introuvable", 404);

export const faqDocumentNotFound = (): DomainError =>
  new DomainError("Document introuvable", 404);

export const parseFaqId = async (
  params: Promise<{ id: string }>,
  notFound: () => DomainError
): Promise<number> => {
  const id = parseId((await params).id);
  if (id === null) {
    throw notFound();
  }
  return id;
};
