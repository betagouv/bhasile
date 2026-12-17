import { getContactStructuresByEmail } from "@/app/api/contacts/contact.service";
import { withContactStructures } from "@/app/api/contacts/contact.util";
import { findDepartements } from "@/app/api/departements/departement.repository";
import { findOperateurId } from "@/app/api/operateurs/operateur.repository";
import { findRegions } from "@/app/api/regions/region.repository";
import { findGrantableStructures } from "@/app/api/structures/structure.repository";
import { isStructureClosed } from "@/app/api/structures/structure.util";
import { createOperateurAccessEvent } from "@/app/api/user-actions/user-action.service";
import { deactivateUser } from "@/app/api/users/user.repository";
import { getAttachableAccount } from "@/app/api/users/user.service";
import { countByStatus, matchesAccountSearch } from "@/app/api/users/user.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { paginateWithTotal, sortRows } from "@/app/utils/list.util";
import { getNow } from "@/app/utils/now.util";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { GrantScope } from "@/generated/prisma/enums";
import {
  NO_GRANT_ERROR,
  NO_OPERATEUR_ERROR,
  OperateurGrantApiWrite,
  OperateurUserApiCreate,
  OperateurUserApiUpdate,
} from "@/schemas/api/operateur-user.schema";
import {
  OperateurUserApiRead,
  OperateurUsersList,
  OperateurUsersQuery,
} from "@/types/operateur-user.type";
import { ACCOUNT_STATUS_LABELS } from "@/utils/agent.util";
import { matchesFilters, parseFilters } from "@/utils/filters.util";
import { canRevertToContact, findGrantConflict } from "@/utils/grant.util";

import { OperateurUserDbRead } from "./operateur-user.db.type";
import {
  activateOperateurUser,
  createOperateurUser,
  findOperateurUserById,
  findOperateurUsers,
  resetOperateurUserToContact,
} from "./operateur-user.repository";
import {
  describeOperateurAccess,
  sortValueForOperateurUserColumn,
  toOperateurUserApiRead,
} from "./operateur-user.util";

export const getOperateurUsersList = async ({
  page,
  search,
  status,
  departements,
  operateurs,
  column,
  direction,
}: OperateurUsersQuery): Promise<OperateurUsersList> => {
  const filters = parseFilters({ departements, operateurs });
  const matchingUsers = (
    await toOperateurUsers(await findOperateurUsers())
  ).filter(
    (user) =>
      matchesFilters(
        {
          departements: user.departementNumeros ?? undefined,
          operateurIds: [user.operateur.id],
        },
        filters
      ) && matchesAccountSearch(user, search)
  );
  const sorted = sortRows(
    matchingUsers.filter((user) => !status || user.status === status),
    (user) => sortValueForOperateurUserColumn(user, column),
    (user) => ({ value: user.email, kind: "text" }),
    direction ?? "asc"
  );
  const { total, rows } = paginateWithTotal(sorted, page, DEFAULT_PAGE_SIZE);

  return {
    operateurUsers: rows,
    totalOperateurUsers: total,
    statusCounts: countByStatus(matchingUsers),
  };
};

export const getOperateurUser = async (
  id: number
): Promise<OperateurUserApiRead | null> => {
  const user = await findOperateurUserById(id);
  return user ? ((await toOperateurUsers([user]))[0] ?? null) : null;
};

export const addOperateurUser = async (
  { email, operateurId, grants }: OperateurUserApiCreate,
  method: string
): Promise<void> => {
  const account = await getAttachableAccount(email);
  await assertValidGrants(operateurId, grants);
  const id = account
    ? await attachOperateurUser(account.id, operateurId, grants)
    : (await createOperateurUser(email, operateurId, grants)).id;

  await createOperateurAccessEvent(method, {
    targetUserId: String(id),
    from: account ? ACCOUNT_STATUS_LABELS[account.status] : "Absent de Bhasile",
    to: await describeSavedAccess(id),
  });
};

export const updateOperateurUserAccess = async (
  id: number,
  input: OperateurUserApiUpdate,
  method: string
): Promise<void> => {
  const user = await getOperateurUser(id);
  if (!user) {
    throw new DomainError("Compte opérateur introuvable", 404);
  }
  if (input.status === "DEACTIVATED") {
    if (user.status === "DEACTIVATED") {
      throw new DomainError("Ce compte est déjà désactivé", 409);
    }
    await deactivateUser(id, getNow());
  } else if (input.grants.length === 0) {
    if (!canRevertToContact(user)) {
      throw new DomainError(NO_GRANT_ERROR, 400);
    }
    await resetOperateurUserToContact(id);
  } else if (!input.operateurId) {
    throw new DomainError(NO_OPERATEUR_ERROR, 400);
  } else {
    await assertValidGrants(input.operateurId, input.grants);
    await activateOperateurUser(id, input.operateurId, input.grants);
  }

  await createOperateurAccessEvent(method, {
    targetUserId: String(id),
    from: describeOperateurAccess(user.status, user),
    to: await describeSavedAccess(id),
  });
};

const toOperateurUsers = async (
  users: OperateurUserDbRead[]
): Promise<OperateurUserApiRead[]> => {
  const structuresByEmail = await getContactStructuresByEmail(
    users.map(({ email }) => email)
  );
  return withContactStructures(
    users,
    structuresByEmail,
    (user) => !!user.operateur
  ).map(({ user, contactStructures }) =>
    toOperateurUserApiRead(user, contactStructures)
  );
};

const assertValidGrants = async (
  operateurId: number,
  grants: OperateurGrantApiWrite[]
): Promise<void> => {
  const structureIds = grants.flatMap((grant) =>
    grant.scope === GrantScope.STRUCTURE ? [grant.structureId] : []
  );
  const [operateur, structures, regions, departements] = await Promise.all([
    findOperateurId(operateurId),
    findGrantableStructures(structureIds),
    findRegions(),
    findDepartements(),
  ]);
  if (!operateur) {
    throw new DomainError("Opérateur introuvable", 404);
  }
  if (structures.length !== new Set(structureIds).size) {
    throw new DomainError("Structure introuvable", 404);
  }
  assertKnownZones(grants, regions, departements);
  const now = getNow();
  if (structures.some((structure) => isStructureClosed(structure, now))) {
    throw new DomainError("Une structure choisie est fermée", 400);
  }
  if (structures.some((structure) => structure.operateurId !== operateurId)) {
    throw new DomainError(
      "Une structure n’appartient pas à l’opérateur choisi",
      400
    );
  }
  const conflict = findGrantConflict(grants, {
    getRegionDepartements: (regionId) =>
      regions
        .find(({ id }) => id === regionId)
        ?.departements.map(({ numero }) => numero) ?? [],
    getStructureDepartement: (structureId) =>
      structures.find(({ id }) => id === structureId)
        ?.departementAdministratif ?? null,
  });
  if (conflict) {
    throw new DomainError(conflict.message, 400);
  }
};

const assertKnownZones = (
  grants: OperateurGrantApiWrite[],
  regions: { id: number }[],
  departements: { numero: string }[]
): void => {
  for (const grant of grants) {
    if (
      grant.scope === GrantScope.REGION &&
      !regions.some(({ id }) => id === grant.regionId)
    ) {
      throw new DomainError("Région introuvable", 404);
    }
    if (
      grant.scope === GrantScope.DEPARTEMENT &&
      !departements.some(({ numero }) => numero === grant.departementNumero)
    ) {
      throw new DomainError("Département introuvable", 404);
    }
  }
};

const attachOperateurUser = async (
  id: number,
  operateurId: number,
  grants: OperateurGrantApiWrite[]
): Promise<number> => {
  await activateOperateurUser(id, operateurId, grants);
  return id;
};

const describeSavedAccess = async (id: number): Promise<string> => {
  const user = await getOperateurUser(id);
  return user ? describeOperateurAccess(user.status, user) : "";
};
