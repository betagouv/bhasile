import { getNow } from "@/app/utils/now.util";
import { ContactStructure } from "@/types/operateur-user.type";

import { resolveDisplayVersion } from "../structure-versions/structure-version.util";
import { isStructureFinalised } from "../structures/structure.util";
import { normalizeEmail } from "../users/user.util";
import { findStructuresWithContactEmails } from "./contact.repository";

export const getContactStructuresByEmail = async (
  emails: string[]
): Promise<Map<string, ContactStructure[]>> => {
  const structuresByEmail = new Map<string, ContactStructure[]>();
  for (const { structure, version } of await getDisplayedContactVersions(
    emails
  )) {
    const { id, codeBhasile, departementAdministratif, operateur } = structure;
    for (const email of new Set(
      version.contacts.flatMap(({ email }) => email ?? [])
    )) {
      structuresByEmail.set(email, [
        ...(structuresByEmail.get(email) ?? []),
        { id, codeBhasile, departementAdministratif, operateur },
      ]);
    }
  }
  return structuresByEmail;
};

export const getContactStructureIds = async (
  email: string
): Promise<number[]> =>
  (await getDisplayedContactVersions([normalizeEmail(email)]))
    .filter(({ version }) => version.contacts.length > 0)
    .map(({ structure }) => structure.id);

const getDisplayedContactVersions = async (emails: string[]) => {
  const now = getNow();
  return (await findStructuresWithContactEmails(emails)).flatMap(
    (structure) => {
      const version = isStructureFinalised(structure, now)
        ? resolveDisplayVersion(structure.structureVersions, now)
        : undefined;
      return version ? [{ structure, version }] : [];
    }
  );
};
