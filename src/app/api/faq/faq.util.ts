import { DomainError } from "@/app/utils/domain-error.util";

export const faqItemNotFound = (): DomainError =>
  new DomainError("Question introuvable", 404);

export const faqDocumentNotFound = (): DomainError =>
  new DomainError("Document introuvable", 404);
