import { DomainError } from "@/app/utils/domain-error.util";

export const supportContactNotFound = (): DomainError =>
  new DomainError("Mois de support introuvable", 404);
