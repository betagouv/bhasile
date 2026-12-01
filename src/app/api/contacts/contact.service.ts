import { getNow } from "@/app/utils/now.util";

import { resolveDisplayVersion } from "../structure-versions/structure-version.util";
import { isStructureFinalised } from "../structures/structure.util";
import { normalizeEmail } from "../users/user.util";
import {
  findContactStructuresByEmails,
  findStructuresWithContactEmail,
} from "./contact.repository";

export const getContactStructuresByEmail = async (
  emails: string[]
): Promise<Map<string, string[]>> => {
  const structuresByEmail = new Map<string, Map<number, string>>();
  for (const { email, structureVersion } of await findContactStructuresByEmails(
    emails
  )) {
    if (!email || !structureVersion?.structure) {
      continue;
    }
    const { structure, nom } = structureVersion;
    const structures = structuresByEmail.get(email) ?? new Map();
    structures.set(
      structure.id,
      [structure.codeBhasile, nom].filter(Boolean).join(" – ")
    );
    structuresByEmail.set(email, structures);
  }
  return new Map(
    [...structuresByEmail].map(([email, structures]) => [
      email,
      [...structures.values()],
    ])
  );
};

export const getContactStructureIds = async (
  email: string
): Promise<number[]> => {
  const now = getNow();
  const structures = await findStructuresWithContactEmail(
    normalizeEmail(email)
  );
  return structures
    .filter(
      (structure) =>
        isStructureFinalised(structure, now) &&
        (resolveDisplayVersion(structure.structureVersions, now)?.contacts
          .length ?? 0) > 0
    )
    .map((structure) => structure.id);
};
