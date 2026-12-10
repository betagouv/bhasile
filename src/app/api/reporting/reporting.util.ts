import { DomainError } from "@/app/utils/domain-error.util";
import { parseId } from "@/app/utils/string.util";

export const supportContactNotFound = (): DomainError =>
  new DomainError("Mois de support introuvable", 404);

export const parseSupportContactId = async (
  params: Promise<{ id: string }>
): Promise<number> => {
  const id = parseId((await params).id);
  if (id === null) {
    throw supportContactNotFound();
  }
  return id;
};
