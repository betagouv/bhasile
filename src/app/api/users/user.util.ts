import { SortKind, SortValue } from "@/app/utils/list.util";
import { normalizeWords } from "@/app/utils/string.util";
import { AccessRole, GrantScope } from "@/generated/prisma/enums";
import { isManageableAccount } from "@/lib/casl/admin.ability";
import { ACCOUNT_STATUSES, AccountStatus } from "@/types/agent.type";
import { SessionGrant } from "@/types/global";
import { PendingAccountColumn } from "@/types/ListColumn";
import {
  AccessRequest,
  PendingAccountApiRead,
} from "@/types/pending-account.type";

import {
  GrantDb,
  PendingAccountDbRead,
  PerimeterDb,
  UserWithGrants,
} from "./user.db.type";

export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

export const getAccountStatus = (user: {
  isActivated: boolean;
  deactivatedAt: Date | null;
}): AccountStatus => {
  if (user.isActivated) {
    return "ACTIVATED";
  }
  return user.deactivatedAt ? "DEACTIVATED" : "PENDING";
};

export const matchesAccountSearch = (
  { email, name }: { email: string; name: string | null },
  search: string | null
): boolean =>
  normalizeWords(`${email} ${name ?? ""}`).includes(
    normalizeWords(search ?? "")
  );

export const countByStatus = (
  accounts: { status: AccountStatus }[]
): Record<AccountStatus, number> =>
  Object.fromEntries(
    ACCOUNT_STATUSES.map((value) => [
      value,
      accounts.filter(({ status }) => status === value).length,
    ])
  ) as Record<AccountStatus, number>;

export const isUnassignedAccount = (account: {
  isSuperAdmin: boolean;
  operateurId: number | null;
  perimeterId: number | null;
  isActivated: boolean;
  deactivatedAt: Date | null;
}): boolean =>
  isManageableAccount(account) &&
  account.operateurId === null &&
  account.perimeterId === null &&
  getAccountStatus(account) !== "ACTIVATED";

export const toPendingAccountApiRead = (
  account: PendingAccountDbRead,
  contactStructures: string[]
): PendingAccountApiRead => ({
  id: account.id,
  email: account.email,
  name: account.name,
  status: getAccountStatus(account),
  request: getAccessRequest(account),
  contactStructures,
  lastConnection: account.lastConnection?.toISOString() ?? null,
});

export const sortValueForPendingAccountColumn = (
  account: PendingAccountApiRead,
  column: PendingAccountColumn
): { value: SortValue; kind: SortKind } => {
  switch (column) {
    case "name":
      return { value: account.name, kind: "text" };
    case "email":
      return { value: account.email, kind: "text" };
    case "profile":
      return { value: getProfileRank(account), kind: "number" };
    case "lastConnection":
      return {
        value: account.lastConnection
          ? Date.parse(account.lastConnection)
          : null,
        kind: "number",
      };
  }
};

export const putRefusedLast = <T extends { status: AccountStatus }>(
  accounts: T[]
): T[] => [
  ...accounts.filter(({ status }) => status !== "DEACTIVATED"),
  ...accounts.filter(({ status }) => status === "DEACTIVATED"),
];

const getAccessRequest = ({
  operateur,
  perimeter,
}: PendingAccountDbRead): AccessRequest | null => {
  if (operateur) {
    return { kind: "operateur", targetName: operateur.name };
  }
  if (perimeter) {
    return { kind: "agent", targetName: perimeter.name };
  }
  return null;
};

const getProfileRank = ({
  request,
  contactStructures,
}: PendingAccountApiRead): number => {
  if (request) {
    return PROFILE_RANKS[request.kind];
  }
  return contactStructures.length > 0
    ? PROFILE_RANKS.contact
    : PROFILE_RANKS.none;
};

const PROFILE_RANKS = { agent: 0, operateur: 1, contact: 2, none: 3 };

export const isAgentUser = (
  user: Pick<UserWithGrants, "isSuperAdmin" | "operateurId" | "perimeter">
): boolean =>
  user.isSuperAdmin || (user.perimeter !== null && user.operateurId === null);

export const getAssignedGrants = (
  user: Pick<
    UserWithGrants,
    "isActivated" | "operateurId" | "perimeter" | "grants"
  >
): GrantDb[] => {
  if (!user.isActivated) {
    return [];
  }
  if (user.operateurId !== null) {
    return user.grants;
  }
  return user.perimeter ? getPerimeterGrants(user.perimeter) : [];
};

export const getPerimeterGrants = (perimeter: PerimeterDb): GrantDb[] => [
  {
    role: AccessRole.LECTEUR,
    scope: GrantScope.NATIONAL,
    region: null,
    departement: null,
    structure: null,
  },
  ...perimeter.grants,
];

export const toContactGrant = (structureId: number): SessionGrant => ({
  role: AccessRole.LECTEUR,
  isNational: false,
  departementNumeros: [],
  regionIds: [],
  structureIds: [structureId],
});

export const toSessionGrant = (grant: GrantDb): SessionGrant => ({
  role: grant.role,
  isNational: grant.scope === GrantScope.NATIONAL,
  departementNumeros: getDepartementNumeros(grant),
  regionIds: getRegionIds(grant),
  structureIds:
    grant.scope === GrantScope.STRUCTURE && grant.structure
      ? [grant.structure.id]
      : [],
});

const getDepartementNumeros = (grant: GrantDb): string[] => {
  if (grant.scope === GrantScope.REGION) {
    return grant.region?.departements.map(({ numero }) => numero) ?? [];
  }
  if (grant.scope === GrantScope.DEPARTEMENT && grant.departement) {
    return [grant.departement.numero];
  }
  return [];
};

const getRegionIds = (grant: GrantDb): number[] => {
  if (grant.scope === GrantScope.REGION && grant.region) {
    return [grant.region.id];
  }
  if (grant.scope === GrantScope.DEPARTEMENT && grant.departement?.regionId) {
    return [grant.departement.regionId];
  }
  return [];
};
